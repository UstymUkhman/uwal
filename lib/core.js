/**
 * @typedef {InstanceType<Awaited<ReturnType<typeof import("./stages").Computation>>>} ComputeStage
 * @typedef {InstanceType<Awaited<ReturnType<typeof import("./stages").Renderer>>>} RenderStage
 * @typedef {import("./pipelines/ComputePipeline").ComputePipelineInstance} ComputePipeline
 * @typedef {import("./pipelines/RenderPipeline").RenderPipelineInstance} RenderPipeline
 *
 * @exports ComputeStage, RenderStage, ComputePipeline, RenderPipeline
 */

export { Scene } from "./Scene";
export { Skybox } from "./Skybox";
export { Device } from "./Device";
export { ERROR_CAUSE } from "./Errors";
export { Renderer, Computation } from "./stages";
export { Node, Node2D, Mesh, Shape } from "./primitives";
export { MeshGeometry, ShapeGeometry } from "./geometries";
export { BLEND_STATE, BINDINGS } from "./pipelines/Constants";
export { PerspectiveCamera, OrthographicCamera, Camera2D } from "./cameras";

console.info(`%cUWAL v${VERSION}`, "background:#005a9c;padding:3px;color:#fff;");
