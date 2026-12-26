let supported: boolean | undefined;

/** Whether the browser can draw with WebGL 2. Some have it turned off, and search engines visit without it. Browser only. */
export function hasWebGl(): boolean {
    if (supported === undefined) {
        const gl = document.createElement("canvas").getContext("webgl2");
        supported = gl !== null;
        // Browsers allow a limited number at once
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return supported;
}
