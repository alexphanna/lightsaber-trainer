class Plane extends Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight, r, g, b) {
        super(viewProjMatrix, viewProjMatrixFromLight);
        this.r = r;
        this.g = g;
        this.b = b;
    }
    initVertexBuffers(gl) {
        // Create a plane
        //  v1------v0
        //  |        | 
        //  |        |
        //  |        |
        //  v2------v3

        // Vertex coordinates
        var vertices = new Float32Array([
            1.0, 0, 1.0,  1.0, 0, -1.0,  -1.0, 0, -1.0,   -1.0, 0, 1.0    // v0-v1-v2-v3
        ]);

        // Colors
        var colors = new Float32Array([
            this.r, this.g, this.b,  this.r, this.g, this.b,  this.r, this.g, this.b,  this.r, this.g, this.b,
        ]);

        // Indices of the vertices
        var indices = new Uint8Array([0, 1, 2,   0, 2, 3]);

        var o = new Object(); // Utilize Object object to return multiple buffer objects together

        // Write vertex information to buffer object
        o.vertexBuffer = initArrayBufferForLaterUse(gl, vertices, 3, gl.FLOAT);
        o.colorBuffer = initArrayBufferForLaterUse(gl, colors, 3, gl.FLOAT);
        o.indexBuffer = initElementArrayBufferForLaterUse(gl, indices, gl.UNSIGNED_BYTE);
        if (!o.vertexBuffer || !o.colorBuffer || !o.indexBuffer) return null; 

        o.numIndices = indices.length;

        // Unbind the buffer object
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);

        return o;
    }
}