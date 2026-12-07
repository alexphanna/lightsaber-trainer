// draw a cylinder from one point to another, with a given radius
// can be diagonal, but must be a straight line
class Arm extends Cylinder {
    constructor(viewProjMatrix, viewProjMatrixFromLight) {
        super(viewProjMatrix, viewProjMatrixFromLight, 1, 1, 0);
    }
    // Rotate and translate the cylinder to stretch from the origin to the hand's position
    stretchToHand(hand, originX) {
        var originY = 0, originZ = 100;
        var handX = hand.g_modelMatrix.elements[12];
        var handY = hand.g_modelMatrix.elements[13];
        var handZ = hand.g_modelMatrix.elements[14];
        
        // Calculate the vector from the origin to the hand
        var dx = handX - originX;
        var dy = handY - originY;
        var dz = handZ - originZ;

        // Calculate the length of the vector
        var length = Math.sqrt(dx * dx + dy * dy + dz * dz);

        // Avoid invalid rotations/scales for zero-length vectors
        if (length < 1e-6) {
            this.g_modelMatrix.setIdentity();
            this.g_modelMatrix.translate(originX, originY, originZ);
            this.g_modelMatrix.scale(0.15, 0.001, 0.15);
            return;
        }

        // Normalize direction (cylinder's default axis is +Y)
        var nx = dx / length;
        var ny = dy / length;
        var nz = dz / length;

        // Reset the model matrix
        this.g_modelMatrix.setIdentity();

        // Translate to the origin
        this.g_modelMatrix.translate(originX, originY, originZ);

        // Rotate +Y to the target direction using axis-angle
        var dot = Math.max(-1, Math.min(1, ny)); // dot((0,1,0), n)
        var angleDeg = Math.acos(dot) * 180 / Math.PI;
        var axisX = nz;
        var axisY = 0;
        var axisZ = -nx;
        var axisLen = Math.sqrt(axisX * axisX + axisZ * axisZ);

        if (axisLen > 1e-6) {
            this.g_modelMatrix.rotate(angleDeg, axisX / axisLen, axisY, axisZ / axisLen);
        } else if (ny < 0) {
            // Opposite direction: rotate 180 around any perpendicular axis
            this.g_modelMatrix.rotate(180, 1, 0, 0);
        }

        // Scale to the length of the vector
        this.g_modelMatrix.scale(0.040, length, 0.040); // scale radius

        console.log(`Arm stretched to hand at (${handX.toFixed(2)}, ${handY.toFixed(2)}, ${handZ.toFixed(2)}) with length ${length.toFixed(2)}`);
    }
}