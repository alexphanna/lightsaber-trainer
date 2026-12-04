class Lightsaber extends Entity {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        super(viewProjMatrix, viewProjMatrixFromLight);
    }
    draw(canvas, normalProgram, shadowProgram, fbo) {
        var cylinder = new Cylinder(this.viewProjMatrix, this.viewProjMatrixFromLight, 0, .5, 1);
        cylinder.g_modelMatrix.set(this.g_modelMatrix);
        cylinder.g_modelMatrix.translate(0, -2.5, 0);
        cylinder.g_modelMatrix.scale(0.1, 5, 0.1);
        cylinder.draw(canvas, normalProgram, shadowProgram, fbo);

        var tip = new Sphere(this.viewProjMatrix, this.viewProjMatrixFromLight,  0, .5, 1);
        tip.g_modelMatrix.set(this.g_modelMatrix);
        tip.g_modelMatrix.translate(0, 2.5, 0);
        tip.g_modelMatrix.scale(0.1, 0.1, 0.1);
        tip.draw(canvas, normalProgram, shadowProgram, fbo);
    }
}