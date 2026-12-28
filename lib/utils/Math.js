/**
 * @module MathUtils
 * @description A set of mathematical variables and functions for general-purpose usage.
 */

import { mat3, mat4, quat, vec2, vec3, vec4, utils } from "wgpu-matrix";
import { ERROR, ThrowWarning } from "#/Errors";
const vec = /*@__PURE__*/ vec3.create();

/**
 * Half PI, defined as `Math.PI / 2`.
 */
export const HPI = Math.PI / 2;

/**
 * Double PI, defined as `Math.PI * 2`.
 */
export const TAU = Math.PI * 2;

/**
 * Constrain a number between `min` and `max` values (inclusive).
 *
 * @param {number} value - Value to constrain.
 * @param {number} [min = 0] - Lower limit.
 * @param {number} [max = 1] - Upper limit.
 */
export function Clamp(value, min = 0, max = 1)
{
    return Math.max(min, Math.min(value, max));
}

/**
 * Get a pseudorandom float between `min` (inclusive) and `max` (exclusive).
 * When `max` is omitted, it defaults to `min` while `min = 0`.
 *
 * @param {number} [min = 1] - Lower or upper limit.
 * @param {number} [max] - Upper limit.
 */
export function Random(min = 1, max)
{
    if (max === void 0)
    {
        max = min;
        min = 0;
    }

    return Math.random() * (max - min) + min;
}

/**
 * Get a pseudorandom integer between `min` and `max` values (inclusive).
 * When `max` is omitted, it defaults to `min` while `min = 0`.
 *
 * @param {number} min - Lower or upper limit.
 * @param {number} [max] - Upper limit.
 */
export function RandomInt(min, max)
{
    if (max === void 0)
    {
        max = min;
        min = 0;
    }

    return (Math.random() * (max - min + 1) | 0) + min;
}

/**
 * Perform Hermite interpolation between two values.
 * Adapted from GLSL's [smoothstep](https://registry.khronos.org/OpenGL-Refpages/gl4/html/smoothstep.xhtml) function.
 *
 * @param {number} value - Value to interpolate.
 * @param {number} [min = 0] - Lower limit.
 * @param {number} [max = 1] - Upper limit.
 */
export function SmoothStep(value, min = 0, max = 1)
{
    if (value <= min)
        return 0;

    if (value >= max)
        return 1;

    value = (value - min) / (max - min);
    return value * value * (3 - 2 * value);
}

/**
 * A variation on the [SmoothStep](#smoothstep) function that has zero 1st and 2nd order derivatives at `x = 0` and `x = 1`.
 * Adapted from three.js' [smootherstep](https://github.com/mrdoob/three.js/blob/ad6961f7fcb52cc3eec877faeb26ea11f611165f/src/math/MathUtils.js#L178-L196) function.
 *
 * @param {number} value - Value to interpolate.
 * @param {number} [min = 0] - Lower limit.
 * @param {number} [max = 1] - Upper limit.
 */
export function SmootherStep(value, min = 0, max = 1)
{
    if (value <= min)
        return 0;

    if (value >= max)
        return 1;

    value = (value - min) / (max - min);
    return value * value * value * (value * (value * 6 - 15) + 10);
}

/**
 * Copy the matrix rotation component into the given 4x4 matrix.
 * Adapted from three.js' [extractRotation](https://github.com/mrdoob/three.js/blob/ad6961f7fcb52cc3eec877faeb26ea11f611165f/src/math/Matrix4.js#L280-L326) method.
 *
 * @param {import("wgpu-matrix").Mat4} src - Matrix to copy the rotation from.
 * @param {import("wgpu-matrix").Mat4} [dst] - Destination matrix.
 */
export function CopyMat4Rotation(src, dst = mat4.identity())
{
    if (!mat4.determinant(src))
        return mat4.identity(dst);

    vec3.set(src[0], src[1], src[2], vec);
    const scaleX = 1 / vec3.length(vec);

    vec3.set(src[4], src[5], src[6], vec);
    const scaleY = 1 / vec3.length(vec);

    vec3.set(src[8], src[9], src[10], vec);
    const scaleZ = 1 / vec3.length(vec);

    dst[0] = src[0] * scaleX;
    dst[1] = src[1] * scaleX;
    dst[2] = src[2] * scaleX;
    dst[3] = 0;

    dst[4] = src[4] * scaleY;
    dst[5] = src[5] * scaleY;
    dst[6] = src[6] * scaleY;
    dst[7] = 0;

    dst[ 8] = src[ 8] * scaleZ;
    dst[ 9] = src[ 9] * scaleZ;
    dst[10] = src[10] * scaleZ;
    dst[11] = 0;

    dst[12] = 0;
    dst[13] = 0;
    dst[14] = 0;
    dst[15] = 1;

    return dst;
}

/**
 * Get the matrix rotation as Euler angles, assuming the upper 3x3 matrix is a pure rotation matrix.
 * Adapted from OGL's [fromRotationMatrix](https://github.com/oframe/ogl/blob/385ce65c352c70734a36dc98c787fdd1d30ddb3b/src/math/functions/EulerFunc.js) function.
 * @throws `ERROR.INVALID_ROTATION_ORDER` if the `order` argument is not valid.
 *
 * @param {import("wgpu-matrix").Mat4} src - Matrix to get the rotation from.
 * @param {import("wgpu-matrix").Vec3 | import("wgpu-matrix").Vec3n} [dst] - Destination vector.
 * @param {string} [order = "XYZ"] - Rotation order.
 */
export function GetMat4Rotation(src, dst = vec3.create(), order = "XYZ")
{
    const edge = 1 - EPSILON;

    if (order === 'XYZ')
    {
        dst[1] = Math.asin(Clamp(src[8], -1));

        if (Math.abs(src[8]) < edge)
        {
            dst[0] = Math.atan2(-src[9], src[10]);
            dst[2] = Math.atan2(-src[4], src[ 0]);
        }
        else
        {
            dst[0] = Math.atan2(src[6], src[5]);
            dst[2] = 0;
        }
    }
    else if (order === 'XZY')
    {
        dst[2] = Math.asin(-Clamp(src[4], -1));

        if (Math.abs(src[4]) < edge)
        {
            dst[0] = Math.atan2(src[6], src[5]);
            dst[1] = Math.atan2(src[8], src[0]);
        }
        else
        {
            dst[0] = Math.atan2(-src[9], src[10]);
            dst[1] = 0;
        }
    }
    else if (order === 'YXZ')
    {
        dst[0] = Math.asin(-Clamp(src[9], -1));

        if (Math.abs(src[9]) < edge)
        {
            dst[1] = Math.atan2(src[8], src[10]);
            dst[2] = Math.atan2(src[1], src[ 5]);
        }
        else
        {
            dst[1] = Math.atan2(-src[2], src[0]);
            dst[2] = 0;
        }
    }
    else if (order === 'YZX')
    {
        dst[2] = Math.asin(Clamp(src[1], -1));

        if (Math.abs(src[1]) < edge)
        {
            dst[0] = Math.atan2(-src[9], src[5]);
            dst[1] = Math.atan2(-src[2], src[0]);
        }
        else
        {
            dst[0] = 0;
            dst[1] = Math.atan2(src[8], src[10]);
        }
    }
    else if (order === 'ZXY')
    {
        dst[0] = Math.asin(Clamp(src[6], -1));

        if (Math.abs(src[6]) < edge)
        {
            dst[1] = Math.atan2(-src[2], src[10]);
            dst[2] = Math.atan2(-src[4], src[ 5]);
        }
        else
        {
            dst[1] = 0;
            dst[2] = Math.atan2(src[1], src[0]);
        }
    }
    else if (order === 'ZYX')
    {
        dst[1] = Math.asin(-Clamp(src[2], -1));

        if (Math.abs(src[2]) < edge)
        {
            dst[0] = Math.atan2(src[6], src[10]);
            dst[2] = Math.atan2(src[1], src[ 0]);
        }
        else
        {
            dst[0] = 0;
            dst[2] = Math.atan2(-src[4], src[5]);
        }
    }
    else
    {
        ThrowWarning(ERROR.INVALID_ROTATION_ORDER, `"${order}" in \`GetMat4Rotation\` function.`);
    }

    return dst;
}

/**
 * Get the maximum scale on a matrix axis.
 * Adapted from OGL's [getMaxScaleOnAxis](https://github.com/oframe/ogl/blob/385ce65c352c70734a36dc98c787fdd1d30ddb3b/src/math/functions/Mat4Func.js#L524-L540) function.
 *
 * @param {import("wgpu-matrix").Mat4} src - Matrix to get the scale from.
 */
export function GetMaxAxisScale(src)
{
    const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = src;

    const x = m11 * m11 + m12 * m12 + m13 * m13;
    const y = m21 * m21 + m22 * m22 + m23 * m23;
    const z = m31 * m31 + m32 * m32 + m33 * m33;

    return Math.sqrt(Math.max(x, y, z));
}

/** @hidden */
export const EuclideanModulo = utils.euclideanModulo;
/** @hidden */
export const DegreesToRadians = utils.degToRad;
/** @hidden */
export const RadiansToDegrees = utils.radToDeg;
/** @hidden */
export const InverseLerp = utils.inverseLerp;
/** @hidden */
export const SetEpsilon = utils.setEpsilon;
/** @hidden */
export const EPSILON = utils.EPSILON;
/** @hidden */
export const Lerp = utils.lerp;

/** @hidden */
export const Quat = quat;
/** @hidden */
export const Mat3 = mat3;
/** @hidden */
export const Mat4 = mat4;
/** @hidden */
export const Vec2 = vec2;
/** @hidden */
export const Vec3 = vec3;
/** @hidden */
export const Vec4 = vec4;
