class Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        this.viewProjMatrix = viewProjMatrix;
        this.viewProjMatrixFromLight = viewProjMatrixFromLight;
        this.g_modelMatrix = new Matrix4();
        this.g_mvpMatrix = new Matrix4();
        this.mvpMatrixFromLight = new Matrix4();
    }
    draw(canvas, normalProgram, shadowProgram, fbo) {
        // Get the rendering context for WebGL
        var gl = getWebGLContext(canvas);
        if (!gl) {
            console.log('Failed to get the rendering context for WebGL');
            return;
        }

        // Set the vertex information
        const o = this.initVertexBuffers(gl);
        if (!o) {
            console.log('Failed to set the vertex information');
            return;
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);               // Change the drawing destination to FBO
        gl.viewport(0, 0, OFFSCREEN_HEIGHT, OFFSCREEN_HEIGHT); // Set view port for FBO
        //gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);   // Clear FBO   

        // draw shadow
        gl.useProgram(shadowProgram); // Set shaders for generating a shadow map
        this.draw2(gl, shadowProgram, o, this.viewProjMatrixFromLight);

        this.mvpMatrixFromLight.set(this.g_mvpMatrix);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);               // Change the drawing destination to color buffer
        gl.viewport(0, 0, canvas.width, canvas.height);
        //gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);    // Clear color and depth buffer

        gl.useProgram(normalProgram); // Set the shader for regular drawing
        gl.uniform1i(normalProgram.u_ShadowMap, 0);  // Pass 0 because gl.TEXTURE0 is enabled

        // Draw normal
        gl.uniformMatrix4fv(normalProgram.u_MvpMatrixFromLight, false, this.mvpMatrixFromLight.elements);

        this.draw2(gl, normalProgram, o, this.viewProjMatrix);
    }
    draw2(gl, program, o, viewProjMatrix) {
        initAttributeVariable(gl, program.a_Position, o.vertexBuffer);
        if (program.a_Color != undefined) // If a_Color is defined to attribute
            initAttributeVariable(gl, program.a_Color, o.colorBuffer);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.indexBuffer);

        // Calculate the model view project matrix and pass it to u_MvpMatrix
        this.g_mvpMatrix.set(viewProjMatrix);
        this.g_mvpMatrix.multiply(this.g_modelMatrix);
        gl.uniformMatrix4fv(program.u_MvpMatrix, false, this.g_mvpMatrix.elements);

        gl.drawElements(gl.TRIANGLES, o.numIndices, gl.UNSIGNED_BYTE, 0);
    }
    initVertexBuffers(gl) {
        // Create a triangle
        //       v2
        //      / | 
        //     /  |
        //    /   |
        //  v0----v1

        // Vertex coordinates
        var vertices = new Float32Array([-0.8, 3.5, 0.0,  0.8, 3.5, 0.0,  0.0, 3.5, 1.8]);
        // Colors
        var colors = new Float32Array([1.0, 0.5, 0.0,  1.0, 0.5, 0.0,  1.0, 0.0, 0.0]);    
        // Indices of the vertices
        var indices = new Uint8Array([0, 1, 2]);

        var o = new Object();  // Utilize Object object to return multiple buffer objects together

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