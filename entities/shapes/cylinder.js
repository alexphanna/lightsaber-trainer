class Cylinder extends Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight, r, g, b, a) {
        super(viewProjMatrix, viewProjMatrixFromLight);
        this.r = r;
        this.g = g;
        this.b = b;
        this.a = a;
    }
    initVertexBuffers(gl) {
        var CYLINDER_DIV = 13;

        var i, ai, si, ci;
        var j, aj, sj, cj;
        var p1, p2;

        var vertices = [];
        var indices = [];
        var colors = [];

        // Generate coordinates
        for (j = 0; j <= CYLINDER_DIV; j++) {
            aj = j * 2 * Math.PI / CYLINDER_DIV;
            sj = Math.sin(aj);
            cj = Math.cos(aj);
            for (i = 0; i <= 1; i++) {
                ai = i * Math.PI / 2;   // was: i * 1
                si = Math.sin(ai);
                ci = Math.cos(ai);

                vertices.push(sj);  // X
                vertices.push(ci);       // Y
                vertices.push(cj);  // Z
                colors.push(this.r);     // R
                colors.push(this.g);     // G
                colors.push(this.b);     // B
                colors.push(this.a);     // A
            }
        }

        // Generate indices
        for (j = 0; j < CYLINDER_DIV; j++) {
            for (i = 0; i < 1; i++) {
                p1 = j * (1+1) + i;
                p2 = p1 + (1+1);

                indices.push(p1);
                indices.push(p2);
                indices.push(p1 + 1);

                indices.push(p1 + 1);
                indices.push(p2);
                indices.push(p2 + 1);
            }
        }

        var o = new Object(); // Utilize Object object to return multiple buffer objects together

        // Write vertex information to buffer object
        o.vertexBuffer = initArrayBufferForLaterUse(gl, new Float32Array(vertices), 3, gl.FLOAT);
        o.colorBuffer = initArrayBufferForLaterUse(gl, new Float32Array(colors), 4, gl.FLOAT);
        o.indexBuffer = initElementArrayBufferForLaterUse(gl, new Uint8Array(indices), gl.UNSIGNED_BYTE);
        if (!o.vertexBuffer || !o.colorBuffer || !o.indexBuffer) return null;

        o.numIndices = indices.length;

        // Unbind the buffer object
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);

        return o;
    }
}