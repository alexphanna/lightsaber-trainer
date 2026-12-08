class Lightsaber extends Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight, hasHands = true) {
        super(viewProjMatrix, viewProjMatrixFromLight);
        this.hasHands = hasHands;
        this.color = [0.0, 1.0, 0.0, .25]; // Green color for the lightsaber
        this.beamWidth = 0.1; // Width of the lightsaber beam
        this.glowWidth = 0.2; // Width of the glow effect
        this.bladeLength = 3;
        this.hiltLength  = 1;
        this.bladeOn = false; // Whether the blade is on or off
    }
    drawOpaque(canvas, normalProgram, shadowProgram, fbo) {
        if (this.bladeOn) {
            var tip = new Hemiphere(this.viewProjMatrix, this.viewProjMatrixFromLight, 1, 1, 1, 1);
            tip.g_modelMatrix.set(this.g_modelMatrix);
            tip.g_modelMatrix.scale(this.beamWidth, this.beamWidth, this.beamWidth);
            tip.draw(canvas, normalProgram, shadowProgram, fbo);

            // draw white center of blade
            var cylinder = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, 1, 1, 1, 1);
            cylinder.g_modelMatrix.set(this.g_modelMatrix);
            cylinder.g_modelMatrix.translate(0, -this.bladeLength, 0);
            cylinder.g_modelMatrix.scale(this.beamWidth, this.bladeLength, this.beamWidth);
            cylinder.draw(canvas, normalProgram, shadowProgram, fbo);
        }

        // hilt, hands, arms  (no blending, depth writes ON — default)
        var hilt = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, .75, .75, .75, 1);
        hilt.g_modelMatrix.set(this.g_modelMatrix);
        hilt.g_modelMatrix.translate(0, -this.hiltLength - this.bladeLength, 0);
        hilt.g_modelMatrix.scale(this.beamWidth, this.hiltLength, this.beamWidth);
        hilt.draw(canvas, normalProgram, shadowProgram, fbo);

        if (this.hasHands) {
            // bottom hand
            var hand = new Hand(this.viewProjMatrix, this.viewProjMatrixFromLight);
            hand.g_modelMatrix.set(this.g_modelMatrix);
            hand.g_modelMatrix.translate(-0.25, -this.hiltLength - this.bladeLength + .25, 0);
            hand.g_modelMatrix.scale(0.25, 0.25, 0.25);
            hand.draw(canvas, normalProgram, shadowProgram, fbo);

            // left arm
            var arm = new Arm(this.viewProjMatrix, this.viewProjMatrixFromLight);
            arm.stretchToHand(hand, -.5);
            arm.draw(canvas, normalProgram, shadowProgram, fbo);

            // top hand
            var hand = new Hand(this.viewProjMatrix, this.viewProjMatrixFromLight);
            hand.g_modelMatrix.set(this.g_modelMatrix);
            hand.g_modelMatrix.translate(0.25, -this.hiltLength - this.bladeLength + 0.75, 0);
            hand.g_modelMatrix.scale(0.25, 0.25, 0.25);
            hand.draw(canvas, normalProgram, shadowProgram, fbo);

            // right arm
            var arm = new Arm(this.viewProjMatrix, this.viewProjMatrixFromLight);
            arm.stretchToHand(hand, .5);
            arm.draw(canvas, normalProgram, shadowProgram, fbo);
        }
    }

    drawGlow(canvas, gl, normalProgram, shadowProgram, fbo) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);

        var tip = new Hemiphere(this.viewProjMatrix, this.viewProjMatrixFromLight, this.color[0], this.color[1], this.color[2], this.color[3]);
        tip.g_modelMatrix.set(this.g_modelMatrix);
        tip.g_modelMatrix.scale(this.glowWidth, this.glowWidth, this.glowWidth);
        tip.draw(canvas, normalProgram, shadowProgram, fbo);

        var cylinder = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, this.color[0], this.color[1], this.color[2], this.color[3]);
        cylinder.g_modelMatrix.set(this.g_modelMatrix);
        cylinder.g_modelMatrix.translate(0, -this.bladeLength, 0);
        cylinder.g_modelMatrix.scale(this.glowWidth, this.bladeLength, this.glowWidth);
        cylinder.draw(canvas, normalProgram, shadowProgram, fbo);

        gl.depthMask(true);
        gl.disable(gl.BLEND);
    }

    translateToMousePosition(ev) {
        const rect = ev.target.getBoundingClientRect();
        const x = ev.clientX, y = ev.clientY;
        if (!(rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom)) return;

        // 1. Mouse NDC
        const ndcX = ((x - rect.left) / rect.width) * 2 - 1;
        const ndcY = 1 - ((y - rect.top) / rect.height) * 2;

        // 2. Invert the combined view-projection (do NOT mutate viewProjMatrix)
        const invVP = new Matrix4().setInverseOf(this.viewProjMatrix);
        if (!invVP) { console.warn('viewProjMatrix is singular'); return; }

        // 3. Unproject near and far points — NOTE the [array] argument
        const pNear = invVP.multiplyVector4(new Vector4([ndcX, ndcY, -1, 1])).elements;
        const pFar  = invVP.multiplyVector4(new Vector4([ndcX, ndcY,  1, 1])).elements;

        // 4. Perspective divide (per-component, using .elements[i])
        const nearX = pNear[0] / pNear[3];
        const nearY = pNear[1] / pNear[3];
        const nearZ = pNear[2] / pNear[3];
        const farX  = pFar[0]  / pFar[3];
        const farY  = pFar[1]  / pFar[3];
        const farZ  = pFar[2]  / pFar[3];

        // 5. Ray direction (normalized)
        let dx = farX - nearX;
        let dy = farY - nearY;
        let dz = farZ - nearZ;
        const len = Math.hypot(dx, dy, dz);
        dx /= len; dy /= len; dz /= len;

        // 6. Intersect with plane z = 5, using the camera position as origin
        if (Math.abs(dz) < 1e-6) return;             // ray parallel to plane
        const t    = ((CAM_Z - 1.1) - CAM_Z) / dz;
        const hitX = CAM_X + t * dx;
        const hitY = CAM_Y + t * dy;

        // 7. Place the saber
        this.g_modelMatrix.setIdentity();
        this.g_modelMatrix.translate(hitX, hitY, CAM_Z - 1.1);
        this.g_modelMatrix.scale(0.25, 0.25, 0.25);

        // 8. rotate z axis of lightsaber, so that the hilt points towards the bottom center of the screen
        const angle = Math.atan2(0 - hitX, 2 - hitY) * 180 / Math.PI; // Convert to degrees
        this.g_modelMatrix.rotate(angle, 0, 0, 1);
    }
}