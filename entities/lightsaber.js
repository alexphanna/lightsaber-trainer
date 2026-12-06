class Lightsaber extends Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        super(viewProjMatrix, viewProjMatrixFromLight);
    }
    draw(canvas, normalProgram, shadowProgram, fbo) {
        var cylinder = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, 1, 1, 1, 1);
        cylinder.g_modelMatrix.set(this.g_modelMatrix);
        cylinder.g_modelMatrix.translate(0, -10, 0);
        cylinder.g_modelMatrix.scale(0.05, 10, 0.05);
        cylinder.draw(canvas, normalProgram, shadowProgram, fbo);

        var cylinder = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, 0, .25, 1, 1);
        cylinder.g_modelMatrix.set(this.g_modelMatrix);
        cylinder.g_modelMatrix.translate(0, -10, 0);
        cylinder.g_modelMatrix.scale(0.1, 10, 0.1);
        cylinder.draw(canvas, normalProgram, shadowProgram, fbo);

        var tip = new Hemiphere(this.viewProjMatrix, this.viewProjMatrixFromLight,  1, 1, 1, 1);
        tip.g_modelMatrix.set(this.g_modelMatrix);
        tip.g_modelMatrix.translate(0, 0, 0);
        tip.g_modelMatrix.scale(0.05, 0.05, 0.05);
        tip.draw(canvas, normalProgram, shadowProgram, fbo);

        var tip = new Hemiphere(this.viewProjMatrix, this.viewProjMatrixFromLight,  0, .25, 1, 1);
        tip.g_modelMatrix.set(this.g_modelMatrix);
        tip.g_modelMatrix.translate(0, 0, 0);
        tip.g_modelMatrix.scale(0.1, 0.1, 0.1);
        tip.draw(canvas, normalProgram, shadowProgram, fbo);
    }
}