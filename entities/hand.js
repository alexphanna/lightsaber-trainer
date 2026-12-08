class Hand extends Sphere {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        super(viewProjMatrix, viewProjMatrixFromLight, 1, .75, .5, 1);
    }
}