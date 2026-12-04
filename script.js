// Shadow_highp.js (c) matsuda and tanaka
// Vertex shader program for generating a shadow map
var SHADOW_VSHADER_SOURCE =
  'attribute vec4 a_Position;\n' +
  'uniform mat4 u_MvpMatrix;\n' +
  'void main() {\n' +
  '  gl_Position = u_MvpMatrix * a_Position;\n' +
  '}\n';

// Fragment shader program for generating a shadow map
var SHADOW_FSHADER_SOURCE =
  '#ifdef GL_ES\n' +
  'precision mediump float;\n' +
  '#endif\n' +
  'void main() {\n' +
  '  const vec4 bitShift = vec4(1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0);\n' +
  '  const vec4 bitMask = vec4(1.0/256.0, 1.0/256.0, 1.0/256.0, 0.0);\n' +
  '  vec4 rgbaDepth = fract(gl_FragCoord.z * bitShift);\n' + // Calculate the value stored into each byte
  '  rgbaDepth -= rgbaDepth.gbaa * bitMask;\n' + // Cut off the value which do not fit in 8 bits
  '  gl_FragColor = rgbaDepth;\n' +
  '}\n';

// Vertex shader program for regular drawing
var VSHADER_SOURCE =
  'attribute vec4 a_Position;\n' +
  'attribute vec4 a_Color;\n' +
  'uniform mat4 u_MvpMatrix;\n' +
  'uniform mat4 u_MvpMatrixFromLight;\n' +
  'varying vec4 v_PositionFromLight;\n' +
  'varying vec4 v_Color;\n' +
  'void main() {\n' +
  '  gl_Position = u_MvpMatrix * a_Position;\n' + 
  '  v_PositionFromLight = u_MvpMatrixFromLight * a_Position;\n' +
  '  v_Color = a_Color;\n' +
  '}\n';

// Fragment shader program for regular drawing
var FSHADER_SOURCE =
  '#ifdef GL_ES\n' +
  'precision mediump float;\n' +
  '#endif\n' +
  'uniform sampler2D u_ShadowMap;\n' +
  'varying vec4 v_PositionFromLight;\n' +
  'varying vec4 v_Color;\n' +
  // Recalculate the z value from the rgba
  'float unpackDepth(const in vec4 rgbaDepth) {\n' +
  '  const vec4 bitShift = vec4(1.0, 1.0/256.0, 1.0/(256.0*256.0), 1.0/(256.0*256.0*256.0));\n' +
  '  float depth = dot(rgbaDepth, bitShift);\n' + // Use dot() since the calculations is same
  '  return depth;\n' +
  '}\n' +
  'void main() {\n' +
  '  vec3 shadowCoord = (v_PositionFromLight.xyz/v_PositionFromLight.w)/2.0 + 0.5;\n' +
  '  vec4 rgbaDepth = texture2D(u_ShadowMap, shadowCoord.xy);\n' +
  '  float depth = unpackDepth(rgbaDepth);\n' + // Recalculate the z value from the rgba
  '  float visibility = (shadowCoord.z > depth + 0.0015) ? 0.7 : 1.0;\n' +
  '  gl_FragColor = vec4(v_Color.rgb * visibility, v_Color.a);\n' +
  '}\n';

var OFFSCREEN_WIDTH = 2048, OFFSCREEN_HEIGHT = 2048;

const CAM_X = 0, CAM_Y = 1, CAM_Z = 100; // Camera position (x, y, z)
const LIGHT_X = 0, LIGHT_Y = 5, LIGHT_Z = CAM_Z + 10; // Light position (x, y, z)

function main() {
  // Retrieve <canvas> element
  var canvas = document.getElementById('webgl');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight; 

  // Get the rendering context for WebGL
  var gl = getWebGLContext(canvas);
  if (!gl) {
    console.log('Failed to get the rendering context for WebGL');
    return;
  }

  // Initialize shaders for generating a shadow map
  var shadowProgram = createProgram(gl, SHADOW_VSHADER_SOURCE, SHADOW_FSHADER_SOURCE);
  shadowProgram.a_Position = gl.getAttribLocation(shadowProgram, 'a_Position');
  shadowProgram.u_MvpMatrix = gl.getUniformLocation(shadowProgram, 'u_MvpMatrix');
  if (shadowProgram.a_Position < 0 || !shadowProgram.u_MvpMatrix) {
    console.log('Failed to get the storage location of attribute or uniform variable from shadowProgram'); 
    return;
  }

  // Initialize shaders for regular drawing
  var normalProgram = createProgram(gl, VSHADER_SOURCE, FSHADER_SOURCE);
  normalProgram.a_Position = gl.getAttribLocation(normalProgram, 'a_Position');
  normalProgram.a_Color = gl.getAttribLocation(normalProgram, 'a_Color');
  normalProgram.u_MvpMatrix = gl.getUniformLocation(normalProgram, 'u_MvpMatrix');
  normalProgram.u_MvpMatrixFromLight = gl.getUniformLocation(normalProgram, 'u_MvpMatrixFromLight');
  normalProgram.u_ShadowMap = gl.getUniformLocation(normalProgram, 'u_ShadowMap');
  if (normalProgram.a_Position < 0 || normalProgram.a_Color < 0 || !normalProgram.u_MvpMatrix ||
      !normalProgram.u_MvpMatrixFromLight || !normalProgram.u_ShadowMap) {
    console.log('Failed to get the storage location of attribute or uniform variable from normalProgram'); 
    return;
  }

  // Initialize framebuffer object (FBO)  
  var fbo = initFramebufferObject(gl);
  if (!fbo) {
    console.log('Failed to initialize frame buffer object');
    return;
  }
  gl.activeTexture(gl.TEXTURE0); // Set a texture object to the texture unit
  gl.bindTexture(gl.TEXTURE_2D, fbo.texture);

  // Set the clear color and enable the depth test
  gl.clearColor(0, 0, 0, 1);
  gl.enable(gl.DEPTH_TEST);

  var viewProjMatrixFromLight = new Matrix4(); // Prepare a view projection matrix for generating a shadow map
  viewProjMatrixFromLight.setPerspective(70.0, OFFSCREEN_WIDTH/OFFSCREEN_HEIGHT, 1.0, 200.0);
  viewProjMatrixFromLight.lookAt(LIGHT_X, LIGHT_Y, LIGHT_Z, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);

  var viewProjMatrix = new Matrix4();          // Prepare a view projection matrix for regular drawing
  viewProjMatrix.setPerspective(45, canvas.width/canvas.height, 1.0, 100.0);
  viewProjMatrix.lookAt(CAM_X, CAM_Y, CAM_Z, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);
    
  var lightsaber = new Lightsaber(viewProjMatrix, viewProjMatrixFromLight);
  //lightsaber.g_modelMatrix.setRotate(currentAngle, 1, 1, 0);
  lightsaber.g_modelMatrix.setTranslate(0, 0, 5);
  lightsaber.g_modelMatrix.scale(0.25, 0.25, 0.25);
  lightsaber.draw(canvas, normalProgram, shadowProgram, fbo);

  canvas.onmousemove = function (ev) {
    const rect = ev.target.getBoundingClientRect();
    const x = ev.clientX, y = ev.clientY;
    if (!(rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom)) return;

    // 1. Mouse NDC
    const ndcX = ((x - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((y - rect.top) / rect.height) * 2;

    // 2. Invert the combined view-projection (do NOT mutate viewProjMatrix)
    const invVP = new Matrix4().setInverseOf(viewProjMatrix);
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
    const t    = ((CAM_Z - 1) - CAM_Z) / dz;
    const hitX = CAM_X + t * dx;
    const hitY = CAM_Y + t * dy;

    // 7. Place the saber
    lightsaber.g_modelMatrix.setIdentity();
    lightsaber.g_modelMatrix.translate(hitX, hitY, CAM_Z - 1);
    lightsaber.g_modelMatrix.scale(0.25, 0.25, 0.25);

    // 8. rotate z axis of lightsaber, so that the hilt points towards the bottom center of the screen
    const angle = Math.atan2(0 - hitX, 2 - hitY) * 180 / Math.PI; // Convert to degrees
    lightsaber.g_modelMatrix.rotate(angle, 0, 0, 1);
  };

  var currentAngle = 0.0; // Current rotation angle (degrees)
  var tick = function() {
    currentAngle = animate(currentAngle);
    
    clearFramebuffer(gl, canvas, fbo); // Clear the FBO before rendering to it

    lightsaber.draw(canvas, normalProgram, shadowProgram, fbo);

    var remote = new Remote(viewProjMatrix, viewProjMatrixFromLight);
    remote.g_modelMatrix.setTranslate(-1, currentAngle / 100, 0);
    remote.g_modelMatrix.scale(0.5, 0.5, 0.5);
    remote.draw(canvas, normalProgram, shadowProgram, fbo);

    var plane = new Plane(viewProjMatrix, viewProjMatrixFromLight);
    plane.g_modelMatrix.scale(1000, 0, 1000);
    plane.draw(canvas, normalProgram, shadowProgram, fbo);

    window.requestAnimationFrame(tick, canvas);
  };
  tick(); 
}

var ANGLE_STEP = 40;   // The increments of rotation angle (degrees)

var last = Date.now(); // Last time that this function was called
function animate(angle) {
  var now = Date.now();   // Calculate the elapsed time
  var elapsed = now - last;
  last = now;
  // Update the current rotation angle (adjusted by the elapsed time)
  var newAngle = angle + (ANGLE_STEP * elapsed) / 1000.0;
  return newAngle % 360;
}
