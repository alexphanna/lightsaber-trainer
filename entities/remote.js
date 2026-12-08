class Remote extends Sphere {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        super(viewProjMatrix, viewProjMatrixFromLight, .9, .9, .9, 1);
        this.lasers = []; // list of x,y,z coordinates of lasers
    }
    fire() {
        // Add a new laser at the current position of the remote
        var laserX = this.g_modelMatrix.elements[12];
        var laserY = this.g_modelMatrix.elements[13];
        var laserZ = this.g_modelMatrix.elements[14];
        this.lasers.push([laserX, laserY, laserZ + 0.5]);

        var audio = new Audio('./resources/blaster.wav');
        audio.play(1)
    }
}