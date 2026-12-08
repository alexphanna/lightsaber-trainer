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
  gl.clearColor(0, .9, 1, 1.0);
  gl.enable(gl.DEPTH_TEST);

  var viewProjMatrixFromLight = new Matrix4(); // Prepare a view projection matrix for generating a shadow map
  viewProjMatrixFromLight.setPerspective(70.0, OFFSCREEN_WIDTH/OFFSCREEN_HEIGHT, 1.0, 200.0);
  viewProjMatrixFromLight.lookAt(LIGHT_X, LIGHT_Y, LIGHT_Z, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);

  var viewProjMatrix = new Matrix4();          // Prepare a view projection matrix for regular drawing
  viewProjMatrix.setPerspective(45, canvas.width/canvas.height, 0.1, 100.0);
  viewProjMatrix.lookAt(CAM_X, CAM_Y, CAM_Z, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);
  
  var lightsaber = new Lightsaber(viewProjMatrix, viewProjMatrixFromLight);

  var remote = new Remote(viewProjMatrix, viewProjMatrixFromLight);

  var lastSwingTime = 0;
  canvas.onmousemove = function (ev) {
    lightsaber.translateToMousePosition(ev);
    lastSwingTime = 0;
  };
  canvas.onmousedown = function (ev) {
    if (ev.button === 0 && lastSwingTime < Date.now() - 250) { // Left mouse button
      // swing forward
      lightsaber.g_modelMatrix.translate(0, 0, -2);
      lightsaber.g_modelMatrix.rotate(-45, 1, 0, 0);
      lastSwingTime = Date.now();
    }
  }
  var lookAtX = 0;
  document.onkeydown = function (ev) {
    if (ev.key === 'a' && lookAtX > -15.0) { // move where camera is looking a little left
      viewProjMatrix.setPerspective(45, canvas.width/canvas.height, 0.1, 100.0);
      viewProjMatrix.lookAt(CAM_X, CAM_Y, CAM_Z, lookAtX - 15.0, 0.0, 0.0, 0.0, 1.0, 0.0);
      lookAtX -= 15.0;
    }
    else if (ev.key === 'd' && lookAtX < 15.0) { // move where camera is looking a little right
      viewProjMatrix.setPerspective(45, canvas.width/canvas.height, 0.1, 100.0);
      viewProjMatrix.lookAt(CAM_X, CAM_Y, CAM_Z, lookAtX + 15.0, 0.0, 0.0, 0.0, 1.0, 0.0);
      lookAtX += 15.0;
    }
    else if (ev.key === ' ') { // move camera forward
      remote.fire();
    }

    // lightsaber color change
    else if (ev.key === '1') { // red
      lightsaber.color = [1.0, 0.0, 0.0, .25];
    }
    else if (ev.key === '2') { // green
      lightsaber.color = [0.0, 1.0, 0.0, .25];
    }
    else if (ev.key === '3') { // blue
      lightsaber.color = [0.0, 0.5, 1.0, .25];
    }
    else if (ev.key === '4') { // purple
      lightsaber.color = [0.5, 0.0, 1, .25];
    }
    else if (ev.key === '5') { // yellow
      lightsaber.color = [1.0, 1.0, 0.0, .25];
    }
    else if (ev.key === '0') { // cyan
      lightsaber.bladeOn = !lightsaber.bladeOn; // toggle blade on/off
      if (lightsaber.bladeOn) {
        var audio = new Audio('./resources/ignite.wav');
        audio.play();
      }
    }
  }

  var tick = function() {
    animateLasers(remote.lasers);

    // swing back
    if (lastSwingTime > 0 && lastSwingTime < Date.now() - 250) {
      lightsaber.g_modelMatrix.rotate(45, 1, 0, 0);
      lightsaber.g_modelMatrix.translate(0, 0, 2);
      lastSwingTime = 0;
    }
    
    clearFramebuffer(gl, canvas, fbo); // Clear the FBO before rendering to it

    // 1) opaque
    lightsaber.drawOpaque(canvas, normalProgram, shadowProgram, fbo);

    remote.g_modelMatrix.setTranslate(remoteX, remoteY, remoteZ);
    remote.g_modelMatrix.scale(0.25, 0.25, 0.25);
    remote.draw(canvas, normalProgram, shadowProgram, fbo);

    for (l of remote.lasers) {
      var laser = new Cylinder(viewProjMatrix, viewProjMatrixFromLight, 1, 0, 0, 1);
      laser.g_modelMatrix.setTranslate(l[0], l[1], l[2]);
      laser.g_modelMatrix.scale(.01, .01, .5);
      laser.g_modelMatrix.rotate(90, 1, 0, 0);
      laser.draw(canvas, normalProgram, shadowProgram, fbo);
    }

    var plane = new Plane(viewProjMatrix, viewProjMatrixFromLight, .1, .1, .1, 1);
    plane.g_modelMatrix.scale(1000, 0, 1000);
    plane.draw(canvas, normalProgram, shadowProgram, fbo);

    var wall = new Plane(viewProjMatrix, viewProjMatrixFromLight, .15, .15, .15, 1);
    wall.g_modelMatrix.rotate(-90, 1, 0, 0);
    wall.g_modelMatrix.translate(0, -90, 5);
    wall.g_modelMatrix.scale(100, 0, 100);
    wall.draw(canvas, normalProgram, shadowProgram, fbo);

    // 2) transparent, back-to-front
    if (lightsaber.bladeOn) {
      lightsaber.drawGlow(canvas, gl, normalProgram, shadowProgram, fbo);
    }

    window.requestAnimationFrame(tick, canvas);
  };
  tick(); 
}

var remoteX = 0.0, remoteY = 1.0, remoteZ = 95.0; // Initial position of the remote
var destinationX = 0.0, destinationY = 1.0, destinationZ = 95.0; // Destination position of the remote
const remoteStep = 0.005; // Step size for moving the remote

var last = Date.now(); // Last time that this function was called
function animateLasers(lasers) {
  var now = Date.now();   // Calculate the elapsed time
  var elapsed = now - last;
  last = now;
  
  // if at destination, pick a new random destination
  if (Math.abs(remoteX - destinationX) < 0.01 && Math.abs(remoteY - destinationY) < 0.01 && Math.abs(remoteZ - destinationZ) < 0.01) {
    destinationX = Math.random() * 2 - 1;
    destinationY = Math.random() + 0.5;
    destinationZ = Math.random() * 5 + 91;
  }

  // Move the remote towards the destination
  remoteX += (destinationX - remoteX) * remoteStep * elapsed;
  remoteY += (destinationY - remoteY) * remoteStep * elapsed;
  remoteZ += (destinationZ - remoteZ) * remoteStep * elapsed;
  
  for (laser of lasers) {
    laser[2] += elapsed * 0.01; // Move the laser forward in the z direction

    if (laser[2] > 100) { // If the laser is out of bounds, remove it from the list
      lasers.splice(lasers.indexOf(laser), 1);
    }
  }
}
