import * as T from 'three'

// Cinematic only. One scene render supplies both colour and depth. No extra
// normals pass or full-size blur chain, and never run on the picture-in-picture.
export function television(renderer) {
  const size = renderer.getDrawingBufferSize(new T.Vector2())
  const target = new T.WebGLRenderTarget(size.x, size.y, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(size.x, size.y),
  })
  const uniforms = {
    image: { value: target.texture }, depth: { value: target.depthTexture },
    pixel: { value: new T.Vector2(1,1).divide(size) },
    inverseProjection: { value: new T.Matrix4() },
  }
  const material = new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec2 tex;
      void main() { tex = uv; gl_Position = vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      uniform sampler2D image, depth;
      uniform vec2 pixel;
      uniform mat4 inverseProjection;
      varying vec2 tex;
      vec3 at(vec2 p) {
        float z = texture2D(depth,p).x;
        vec4 v = inverseProjection * vec4(p*2.-1.,z*2.-1.,1.);
        return v.xyz / v.w;
      }
      void main() {
        vec3 p = at(tex);
        vec3 normal = normalize(cross(dFdx(p), dFdy(p)) + vec3(0.,0.,1e-8));
        float ao = 0.;
        vec3 glow = vec3(0.);
        vec3 base = texture2D(image,tex).rgb;
        float radius = clamp(0.10 / max(0.0001, length(dFdy(p))), 2., 15.);
        for (int i=0; i<12; ++i) {
          float a = float(i)*2.39996;
          vec2 stepUV = vec2(cos(a),sin(a)) * pixel * (0.22+float(i)*0.071);
          vec3 delta = at(tex+radius*stepUV)-p;
          float r = max(length(delta),0.0001);
          ao += max(0., dot(normal,delta)/r - 0.11)*(1.-smoothstep(0.045,0.48,r));
          vec3 light = texture2D(image,tex+stepUV*10.).rgb;
          glow += max(light-vec3(0.88),vec3(0.));
        }
        vec3 c = base * (1.-min(0.25,ao*0.054)) + glow*0.012;
        float y = dot(c,vec3(0.2126,0.7152,0.0722));
        c = mix(vec3(y),c,1.045) * vec3(1.018,1.002,0.99);
        gl_FragColor = vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let lastScene = { calls: 0, triangles: 0 }
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled = false
  const screen = new T.OrthographicCamera(-1,1,1,-1,0,1)
  return {
    draw(scene, camera) {
      renderer.getDrawingBufferSize(size)
      target.setSize(size.x,size.y)
      uniforms.pixel.value.set(1/size.x,1/size.y)
      uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
      renderer.setRenderTarget(target)
      try {
        const gl = renderer.getContext()
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete render target')
        renderer.render(scene,camera)
        lastScene = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
      } finally { renderer.setRenderTarget(null) }
      renderer.render(quad,screen)
    },
    stats: () => lastScene,
    dispose() {
      target.dispose()
      quad.geometry.dispose()
      material.dispose()
    },
  }
}
