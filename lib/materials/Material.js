/** @module Material */

import { vec3, vec4 } from "wgpu-matrix";
import { MeshVertex, Emissive, Color } from "#/shaders";
import { MergeObjects, GetGPUColorValue } from "#/utils";

/**
 * @typedef {Object} MaterialOptions
 * @property {Emission[keyof Emission]} [emission]
 * @property {ShaderModuleDescriptor | ShaderCode} [shader]
 *
 * @typedef {Readonly<{ NONE: 0, COLOR: 1, MAP: 2 }>} Emission
 * @typedef {MaterialOptions | ShaderCode} ShaderOptions
 *
 * @exports MaterialOptions, ShaderOptions
 */

/**
 * @abstract
 * @noInheritDoc
 */
export class Material
{
    /**
     * @type {RenderPipeline}
     */
    Pipeline;

    /** @type {string} */ #Label;
    /** @type {Renderer} */ #Renderer;
    /** @type {MaterialOptions} */ Options;

    /** @type {GPUBuffer | undefined} */ #ColorBuffer;
    /** @type {Vec4} */ #Color = vec4.create(1, 1, 1, 1);

    /** @type {GPUBuffer | undefined} */ #EmissiveBuffer;
    /** @type {Vec4} */ #Emissive = vec4.create(0, 0, 0, 1);

    /**
     * @import {Vec4} from "wgpu-matrix"
     * @import {ColorParam} from "#/utils/Color"
     * @import {RenderPipelineDescriptor} from "#/stages/RenderStage"
     * @import {ShaderModuleDescriptor, ShaderCode} from "../pipelines/Pipeline"
     */

    /**
     * @param {Renderer} Renderer
     * @param {ShaderOptions} options
     * @param {string} [label = "Material"]
     */
    constructor(Renderer, options, label = "Material")
    {
        this.Options = typeof options === "object" && !Array.isArray(options) && options || { shader: options };

        this.Pipeline = new Renderer.Pipeline(
            /** @type {ShaderModuleDescriptor} */ (this.Options.shader || {}).pipelineLabel || label
        );

        this.#Renderer = Renderer;
        this.#Label = label;
    }

    #UpdateColorBuffer()
    {
        this.#ColorBuffer && this.Pipeline.WriteBuffer(
            /** @type {GPUBuffer} */ (this.#ColorBuffer),
            /** @type {GPUAllowSharedBufferSource} */ (this.#Color)
        );
    }

    #CreateEmissiveBuffer()
    {
        return this.#EmissiveBuffer ??= this.Pipeline.CreateUniformBuffer(
            "emissiveColor", { label: `${this.#Label} Emissive Color Buffer` }
        ).buffer;
    }

    #UpdateEmissiveBuffer()
    {
        this.Pipeline.WriteBuffer(
            /** @type {GPUBuffer} */ (this.#EmissiveBuffer),
            /** @type {GPUAllowSharedBufferSource} */ (this.#Emissive)
        );
    }

    /**
     * @returns {string}
     */
    GetVertexEntry()
    {
        const emission = this.Options.emission || 0;
        return emission === 2 && "vertexUV" || "vertex";
    }

    /**
     * @returns {string}
     */
    GetFragmentEntry()
    {
        const emission = this.Options.emission || 0;
        return emission === 2 && "fragmentUV" || "fragment";
    }

    /**
     * @protected
     * @param {MaterialOptions | ShaderCode} [_options]
     * @param {(string | undefined)[]} [defaultShaders]
     */
    GetShaderCode(_options, defaultShaders = [])
    {
        const { shader, emission = 0 } = this.Options;

        const Shader = (Array.isArray(shader) || typeof shader === "string") && shader
            || (/** @type {ShaderModuleDescriptor} */ (shader ?? {}))?.shader || [];

        const EmissiveShader = emission === 2 && Emissive.Map || emission && Emissive.Color || "";

        if (Array.isArray(Shader))
        {
            let [vertex = MeshVertex, fragment = Color] = defaultShaders;

            if (emission)
            {
                // Default emissive shader is already included in "Color.frag.wgsl",
                // so if a custom emission is set, the default one needs to be removed.
                fragment = fragment.replace(Emissive.None, "");
            }

            const [Vertex = vertex, Fragment = fragment] = Shader;
            return `${Vertex}\n\n${EmissiveShader}\n\n${Fragment}`;
        }

         return `${EmissiveShader}\n\n${Shader}`;
    }

    /**
     * @protected
     * @param {RenderPipelineDescriptor} pipelineDescriptor
     * @param {RenderPipelineDescriptor} [materialDescriptor]
     */
    async CreatePipeline(pipelineDescriptor, materialDescriptor)
    {
        this.#ColorBuffer = this.Pipeline.CreateUniformBuffer(
            "color", { label: `${this.#Label} Color Buffer` }
        ).buffer;

        this.#UpdateColorBuffer();
        pipelineDescriptor.label ??= this.#Label;
        MergeObjects(pipelineDescriptor, materialDescriptor);

        // Add a default multisample state if the renderer uses a multisample texture, but the pipeline doesn't have one.
        if (this.#Renderer.MultisampleTexture && !Object.hasOwn(pipelineDescriptor, "multisample"))
        {
            MergeObjects(pipelineDescriptor, { multisample: this.Pipeline.CreateMultisampleState() });
        }

        return await this.#Renderer.AddPipeline(this.Pipeline, pipelineDescriptor);
    }

    /**
     * @abstract
     * @param {import("../stages/RenderStage").RenderPipelineDescriptor} [materialDescriptor]
     */
    async AddPipeline(materialDescriptor)
    {
        return this.CreatePipeline({}, materialDescriptor);
    }

    /**
     * @param {ColorParam} color - Material color.
     */
    set Color(color)
    {
        this.#Color.set(GetGPUColorValue(color));
        this.#UpdateColorBuffer();
    }

    /**
     * @returns {Vec4} The color of the material.
     */
    get Color()
    {
        return this.#Color;
    }

    /**
     * @returns {GPUBuffer | undefined} Color buffer created by the [CreatePipeline](#createpipeline) method.
     */
    get ColorBuffer()
    {
        return this.#ColorBuffer;
    }

    /**
     * @param {ColorParam} color - Emissive color.
     */
    set Emissive(color)
    {
        this.#CreateEmissiveBuffer();
        const [r, g, b] = GetGPUColorValue(color);
        this.#Emissive.set([r, g, b]);
        this.#UpdateEmissiveBuffer();
    }

    /**
     * @returns {Vec4} Emitted color.
     */
    get Emissive()
    {
        return vec3.copy(this.#Emissive);
    }

    /**
     * @param {number} intensity - Emissive intensity.
     */
    set EmissiveIntensity(intensity)
    {
        this.#CreateEmissiveBuffer();
        this.#Emissive[3] = intensity;
        this.#UpdateEmissiveBuffer();
    }

    get EmissiveIntensity()
    {
        return this.#Emissive[3];
    }

    /**
     * @returns {GPUBuffer | undefined} Color buffer created by the [CreatePipeline](#createpipeline) method.
     */
    get EmissiveBuffer()
    {
        return this.#EmissiveBuffer;
    }

    Destroy()
    {
        if (this.Pipeline)
        {
            this.Pipeline.Destroy();
            this.#Renderer.RemovePipeline(this.Pipeline);
        }

        this.#EmissiveBuffer = this.#EmissiveBuffer?.destroy();
        this.#ColorBuffer = this.#ColorBuffer?.destroy();
    }
}
