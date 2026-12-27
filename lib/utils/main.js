import { Texture as TextureUtils } from "./Texture";
export * as MathUtils from "./Math";
export { Color } from "./Color";

/**
 * Utility class to create and manage textures and samplers. Upon instantiation, it returns a promise of itself.
 * @param {Renderer} [Renderer] - Optional `Renderer` instance required in some methods.
 * @param {typeof import("../Device").Device} [Device] - Optional [Device](./Device) class to extract the
 * [GPUDevice](https://www.w3.org/TR/webgpu/#gpudevice) from. Required when this class is imported from `"uwal/utils"`.
 * @example const Texture = new (await UWAL.Texture());
 */
export function Texture(Renderer, Device)
{
    return /** @type {Promise<TextureUtils & { new(): TextureUtils}>} */ ((async () =>
    {
        Device ||= (await import("../Device.js")).Device;
        const { PreferredCanvasFormat } = Device;
        const device = await Device.GPUDevice;

        return device && new Proxy(TextureUtils,
        {
            construct(TextureUtils)
            {
                return new TextureUtils(device, PreferredCanvasFormat, Renderer);
            }
        });
    })());
}
