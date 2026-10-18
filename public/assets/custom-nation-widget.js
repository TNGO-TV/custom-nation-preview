(() => {
  const script = document.currentScript;
  const config = {
    accent: script?.dataset.accent || "#b84c41",
    casing: script?.dataset.casing || "#baae91",
    email: script?.dataset.email || "sales@customnation.co.za",
    phone: script?.dataset.phone || "+27 68 637 3249",
    title: script?.dataset.title || "Custom Nation",
    model: script?.dataset.model || "",
  };
  const MODEL_PARTS = [
    "/assets/chat-trigger/part-00.txt",
    "/assets/chat-trigger/part-01a.txt",
    "/assets/chat-trigger/part-01b.txt",
    "/assets/chat-trigger/part-02a.txt",
    "/assets/chat-trigger/part-02b.txt",
    "/assets/chat-trigger/part-03a1.txt",
    "/assets/chat-trigger/part-03a2.txt",
    "/assets/chat-trigger/part-03a3.txt",
    "/assets/chat-trigger/part-03a4.txt",
    "/assets/chat-trigger/part-03b1.txt",
    "/assets/chat-trigger/part-03b2.txt",
    "/assets/chat-trigger/part-03b3.txt",
    "/assets/chat-trigger/part-03b4.txt",
    "/assets/chat-trigger/part-04a1.txt",
    "/assets/chat-trigger/part-04a2.txt",
    "/assets/chat-trigger/part-04a3.txt",
    "/assets/chat-trigger/part-04a4.txt",
    "/assets/chat-trigger/part-04b1a.txt",
    "/assets/chat-trigger/part-04b1b.txt",
    "/assets/chat-trigger/part-04b2a.txt",
    "/assets/chat-trigger/part-04b2b.txt",
    "/assets/chat-trigger/part-04b3a.txt",
    "/assets/chat-trigger/part-04b3b.txt",
    "/assets/chat-trigger/part-04b4a.txt",
    "/assets/chat-trigger/part-04b4b.txt",
    "/assets/chat-trigger/part-05a1a.txt",
    "/assets/chat-trigger/part-05a1b.txt",
    "/assets/chat-trigger/part-05a2a.txt",
    "/assets/chat-trigger/part-05a2b.txt",
    "/assets/chat-trigger/part-05a3a.txt",
    "/assets/chat-trigger/part-05a3b.txt",
    "/assets/chat-trigger/part-05a4a.txt",
    "/assets/chat-trigger/part-05a4b.txt",
    "/assets/chat-trigger/part-05b1a.txt",
    "/assets/chat-trigger/part-05b1b.txt",
    "/assets/chat-trigger/part-05b2a.txt",
    "/assets/chat-trigger/part-05b2b.txt",
    "/assets/chat-trigger/part-05b3a.txt",
    "/assets/chat-trigger/part-05b3b.txt",
    "/assets/chat-trigger/part-05b4a.txt",
    "/assets/chat-trigger/part-05b4b.txt",
    "/assets/chat-trigger/part-06.txt",
  ];

  const mount = () => {
    if (!document.body || document.getElementById("custom-nation-chat")) return;
    const host = document.createElement("div");
    host.id = "custom-nation-chat";
    const root = host.attachShadow({ mode: "open" });
    const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 154" fill="none">
<style>:root{--accent:#b84c41;--casing:#baae91}.tab{animation:tab 2.4s cubic-bezier(.32,.06,.21,.99) infinite;transform-origin:31px 20px;transform-box:view-box}.trigger{animation:trigger 2.4s cubic-bezier(.32,.06,.21,.99) infinite;transform-origin:67px 90px;transform-box:view-box}@keyframes tab{0%,10%,100%{transform:translateX(0)}38%,64%{transform:translateX(6px)}76%{transform:translateX(5px)}}@keyframes trigger{0%,10%,100%{transform:rotate(0)}38%,64%{transform:rotate(-9deg)}76%{transform:rotate(-7deg)}}@media(prefers-reduced-motion:reduce){.tab,.trigger{animation:none}}</style>
<path d="M35 22h91q21 0 21 21v31q0 22-21 22H35Q13 96 13 74V44q0-22 22-22Z" fill="#292e2c" stroke="var(--casing)" stroke-width="3"/>
<path d="M17 18h31v7H23v12h-6Z" fill="#202422" stroke="var(--casing)"/>
<g class="tab"><path d="M18 14q0-4 4-4h8q4 0 4 4v17q0 4-4 4h-8q-4 0-4-4Z" fill="var(--accent)" stroke="var(--accent)" stroke-width="1.3"/></g>
<g fill="var(--accent)"><circle cx="50" cy="56" r="4.4"/><circle cx="81" cy="56" r="4.4"/><circle cx="112" cy="56" r="4.4"/></g>
<circle cx="65" cy="96" r="6.5" fill="#222624" stroke="var(--casing)" stroke-width="1.5"/>
<g class="trigger"><path d="M66 91c0 10 4 17 12 24 8 7 12 14 12 20 0 5-2 9-6 13" stroke="#151817" stroke-width="10" stroke-linecap="round"/><path d="M66 91c0 10 4 17 12 24 8 7 12 14 12 20 0 5-2 9-6 13" stroke="var(--casing)" stroke-width="6" stroke-linecap="round"/></g>
</svg>`;
    root.innerHTML = `
    <style>
      :host{--cn-accent:${config.accent};--cn-casing:${config.casing};font-family:Arial,sans-serif}
      *{box-sizing:border-box}.launcher{position:fixed;z-index:2147483646;right:20px;bottom:20px;width:68px;height:68px;border:1px solid color-mix(in srgb,var(--cn-accent) 78%,#fff);border-radius:21px;background:var(--cn-accent);box-shadow:0 12px 30px #0008;cursor:pointer;display:grid;place-items:center;padding:0}.launcher svg,.launcher canvas{width:54px;height:54px}.launcher canvas{display:block}.launcher .svg-icon[hidden],.launcher canvas[hidden]{display:none}.panel{position:fixed;z-index:2147483645;right:20px;bottom:101px;width:min(360px,calc(100vw - 32px));height:min(470px,calc(100vh - 125px));border:1px solid #ded9cf;border-radius:18px;overflow:hidden;background:#fbfaf6;box-shadow:0 20px 60px #0009;display:flex;flex-direction:column;animation:cnIn .22s ease-out}.panel[hidden]{display:none}@keyframes cnIn{from{opacity:0;transform:translateY(8px) scale(.98)}}.head{display:flex;align-items:center;gap:11px;padding:12px;border-bottom:1px solid #e6e0d7}.avatar{width:44px;height:44px;border-radius:13px;background:var(--cn-accent);display:grid;place-items:center}.avatar svg{width:35px;height:35px}.identity{flex:1;color:#272822}.identity b{display:block;font-family:Georgia,serif;font-size:16px}.identity span{font-size:11px;color:#777}.close{border:1px solid #e4ddd2;border-radius:9px;background:#fff;width:31px;height:31px;cursor:pointer}.body{flex:1;padding:18px 14px;color:#484740;font-size:13px;line-height:1.5;overflow:auto}.bubble{max-width:90%;padding:11px 12px;border:1px solid #e2ddd3;border-radius:4px 14px 14px;background:#fff}.actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:14px}.actions a{padding:7px 10px;border:1px solid #ddd6ca;border-radius:999px;color:#393a34;text-decoration:none;font-size:11px}.foot{padding:11px;border-top:1px solid #e6e0d7}.compose{display:flex;gap:7px}.compose input{flex:1;min-width:0;border:1px solid #ddd7cd;border-radius:11px;padding:11px}.compose button{border:0;border-radius:10px;padding:0 14px;color:#fff;background:var(--cn-accent);cursor:pointer}.note{margin:7px 2px 0;color:#888;font-size:9px}
      @media(max-width:480px){.launcher{right:14px;bottom:14px}.panel{right:14px;bottom:94px;width:calc(100vw - 28px)}}
    </style>
    <section class="panel" hidden role="dialog" aria-label="${config.title} chat">
      <header class="head"><div class="avatar">${icon}</div><div class="identity"><b>${config.title}</b><span>Store support</span></div><button class="close" aria-label="Close chat">×</button></header>
      <div class="body"><div class="bubble">Welcome to ${config.title}. How can the team help?</div><div class="actions"><a href="mailto:${config.email}?subject=Precision%20rifle%20work">Precision rifle work</a><a href="mailto:${config.email}?subject=Existing%20order">Existing order</a><a href="tel:${config.phone.replace(/\s/g, "")}">Call the team</a></div></div>
      <footer class="foot"><form class="compose"><input aria-label="Message" placeholder="Write a message…"><button>Send</button></form><p class="note">Messages open your email app until a live chat service is connected.</p></footer>
    </section>
    <button class="launcher" aria-label="Open store chat" aria-expanded="false"><span class="svg-icon">${icon}</span><canvas hidden aria-hidden="true"></canvas></button>`;
    document.body.append(host);
    const panel = root.querySelector(".panel");
    const launcher = root.querySelector(".launcher");
    const close = root.querySelector(".close");
    const toggle = (open) => {
      panel.hidden = !open;
      launcher.setAttribute("aria-expanded", String(open));
      launcher.setAttribute("aria-label", open ? "Minimize store chat" : "Open store chat");
    };
    launcher.addEventListener("click", () => toggle(panel.hidden));
    close.addEventListener("click", () => toggle(false));
    root.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = root.querySelector("input");
      const text = input.value.trim();
      if (text) location.href = `mailto:${config.email}?subject=Website%20chat%20enquiry&body=${encodeURIComponent(text)}`;
    });

    const viewer = createTriggerViewer(root.querySelector("canvas"), root.querySelector(".svg-icon"));
    window.CustomNationChat = {
      open: () => toggle(true),
      close: () => toggle(false),
      setColors: ({ accent, casing } = {}) => {
        if (accent) host.style.setProperty("--cn-accent", accent);
        if (casing) host.style.setProperty("--cn-casing", casing);
        viewer.setColors({ accent, casing });
      },
    };
    viewer.load(config.model ? [config.model] : MODEL_PARTS, { accent: config.accent, casing: config.casing });
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });

  function createTriggerViewer(canvas, fallback) {
    let gl = null;
    let program = null;
    let meshes = [];
    let nodes = [];
    let materials = [];
    let channels = [];
    let duration = 2.4;
    let mvpLoc = null;
    let modelLoc = null;
    let colorLoc = null;
    let viewProj = null;
    let running = false;
    let raf = 0;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    function setColors({ accent, casing } = {}) {
      if (!materials.length) return;
      if (accent) paintNamed("Accent", accent);
      if (casing) paintNamed("Casing", casing);
      if (reduce && gl) draw(0);
    }

    function paintNamed(name, hex) {
      const linear = hexToLinear(hex);
      if (!linear) return;
      for (const material of materials) {
        if (material.name === name) material.color.set(linear);
      }
    }

    function load(urls, colors) {
      Promise.all(
        urls.map((url) =>
          fetch(url).then((response) => {
            if (!response.ok) throw new Error("chat model missing");
            return response.arrayBuffer();
          }),
        ),
      )
        .then((parts) => glbBytes(parts))
        .then((bytes) => start(decodeModel(bytes), colors))
        .catch(() => {
          canvas.hidden = true;
          fallback.hidden = false;
        });
    }

    function start(model, colors) {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
      });
      if (!gl) throw new Error("webgl unavailable");
      program = linkProgram(gl);
      mvpLoc = gl.getUniformLocation(program, "uMvp");
      modelLoc = gl.getUniformLocation(program, "uModel");
      colorLoc = gl.getUniformLocation(program, "uColor");
      nodes = model.nodes;
      materials = model.materials;
      channels = model.channels;
      duration = model.duration || 2.4;
      meshes = model.meshes.map((mesh) => uploadMesh(gl, program, mesh));
      setColors(colors);
      viewProj = frameCamera(model);
      fallback.hidden = true;
      canvas.hidden = false;
      resize();
      running = true;
      const started = performance.now();
      const tick = (now) => {
        if (!running) return;
        try {
          const elapsed = reduce || document.hidden ? 0 : ((now - started) / 1000) % duration;
          draw(elapsed);
        } catch {
          running = false;
          canvas.hidden = true;
          fallback.hidden = false;
          return;
        }
        if (!reduce) raf = requestAnimationFrame(tick);
      };
      document.addEventListener("visibilitychange", () => {
        if (!reduce && !document.hidden && running) {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(tick);
        }
      });
      raf = requestAnimationFrame(tick);
    }

    function resize() {
      const css = 54;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(css * dpr);
      canvas.height = Math.round(css * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function draw(time) {
      if (!gl) return;
      applyAnimation(nodes, channels, time);
      const worlds = worldMatrices(nodes);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(program);
      for (const mesh of meshes) {
        const model = worlds[mesh.node];
        const mvp = multiply(viewProj, model);
        gl.uniformMatrix4fv(modelLoc, false, model);
        gl.uniformMatrix4fv(mvpLoc, false, mvp);
        gl.uniform3fv(colorLoc, materials[mesh.material].color);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.positions);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normals);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        if (mesh.indices) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        } else {
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        }
      }
    }

    return { load, setColors };
  }

  async function glbBytes(parts) {
    if (parts.length === 1) {
      const bytes = new Uint8Array(parts[0]);
      if (bytes.length > 4 && bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) return bytes;
      return inflateModel(base64ToBytes(new TextDecoder().decode(bytes)));
    }
    const text = parts.map((part) => new TextDecoder().decode(part)).join("");
    return inflateModel(base64ToBytes(text));
  }

  async function inflateModel(bytes) {
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return bytes;
  }

  function decodeModel(bytes) {
    const payload = bytes;
    const jsonLength = readU32(payload, 12);
    const json = JSON.parse(new TextDecoder().decode(payload.subarray(20, 20 + jsonLength)));
    const binStart = 20 + jsonLength + 8;
    const bin = payload.subarray(binStart);
    const materials = (json.materials || []).map((material) => ({
      name: material.name || "",
      color: new Float32Array(material.pbrMetallicRoughness?.baseColorFactor?.slice(0, 3) || [0.7, 0.7, 0.7]),
    }));
    const nodes = (json.nodes || []).map((node) => ({
      name: node.name || "",
      translation: Float32Array.from(node.translation || [0, 0, 0]),
      rotation: Float32Array.from(node.rotation || [0, 0, 0, 1]),
      scale: Float32Array.from(node.scale || [1, 1, 1]),
      baseTranslation: Float32Array.from(node.translation || [0, 0, 0]),
      baseRotation: Float32Array.from(node.rotation || [0, 0, 0, 1]),
      children: node.children || [],
      mesh: node.mesh,
    }));
    const meshes = [];
    nodes.forEach((node, nodeIndex) => {
      if (node.mesh == null) return;
      const primitive = json.meshes[node.mesh].primitives[0];
      meshes.push({
        node: nodeIndex,
        material: primitive.material || 0,
        positions: readFloats(json, bin, primitive.attributes.POSITION),
        normals: readFloats(json, bin, primitive.attributes.NORMAL),
        indices: primitive.indices == null ? null : readIndices(json, bin, primitive.indices),
        min: json.accessors[primitive.attributes.POSITION].min,
        max: json.accessors[primitive.attributes.POSITION].max,
      });
    });
    const channels = [];
    let duration = 2.4;
    for (const animation of json.animations || []) {
      for (const channel of animation.channels || []) {
        const sampler = animation.samplers[channel.sampler];
        const times = readFloats(json, bin, sampler.input);
        const values = readFloats(json, bin, sampler.output);
        const output = json.accessors[sampler.output];
        duration = Math.max(duration, times[times.length - 1] || 0);
        channels.push({
          node: channel.target.node,
          path: channel.target.path,
          times,
          values,
          components: output.type === "VEC4" ? 4 : output.type === "VEC3" ? 3 : 1,
        });
      }
    }
    return { nodes, meshes, materials, channels, duration };
  }

  function readU32(bytes, offset) {
    return (
      (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
      0
    );
  }

  function base64ToBytes(text) {
    const clean = text.replace(/\s+/g, "");
    const binary = atob(clean);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  }

  function accessorLayout(json, index) {
    const accessor = json.accessors[index];
    const view = json.bufferViews[accessor.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
    const size = accessor.componentType === 5123 ? 2 : 4;
    return {
      accessor,
      start: (view.byteOffset || 0) + (accessor.byteOffset || 0),
      stride: view.byteStride || components * size,
      components,
      size,
    };
  }

  function readFloats(json, bin, index) {
    const layout = accessorLayout(json, index);
    const out = new Float32Array(layout.accessor.count * layout.components);
    const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    for (let i = 0; i < layout.accessor.count; i += 1) {
      for (let c = 0; c < layout.components; c += 1) {
        out[i * layout.components + c] = view.getFloat32(layout.start + i * layout.stride + c * 4, true);
      }
    }
    return out;
  }

  function readIndices(json, bin, index) {
    const layout = accessorLayout(json, index);
    const out = new Uint16Array(layout.accessor.count);
    const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    for (let i = 0; i < layout.accessor.count; i += 1) {
      out[i] = view.getUint16(layout.start + i * layout.stride, true);
    }
    return out;
  }

  function applyAnimation(nodes, channels, time) {
    for (const node of nodes) {
      node.translation.set(node.baseTranslation);
      node.rotation.set(node.baseRotation);
    }
    for (const channel of channels) {
      const sample = sampleChannel(channel, time);
      const node = nodes[channel.node];
      if (channel.path === "translation") {
        if (channel.components === 1) node.translation[0] = sample[0];
        else node.translation.set(sample);
      } else if (channel.path === "rotation") {
        node.rotation.set(sample);
      }
    }
  }

  function sampleChannel(channel, time) {
    const { times, values, components } = channel;
    const wrapped = time % (times[times.length - 1] || 1);
    let index = 0;
    while (index < times.length - 2 && times[index + 1] < wrapped) index += 1;
    const span = times[index + 1] - times[index] || 1;
    const mix = Math.min(1, Math.max(0, (wrapped - times[index]) / span));
    const out = new Float32Array(components);
    for (let c = 0; c < components; c += 1) {
      const a = values[index * components + c];
      const b = values[(index + 1) * components + c];
      out[c] = a + (b - a) * mix;
    }
    if (components === 4) {
      const length = Math.hypot(out[0], out[1], out[2], out[3]) || 1;
      out[0] /= length;
      out[1] /= length;
      out[2] /= length;
      out[3] /= length;
    }
    return out;
  }

  function worldMatrices(nodes) {
    const worlds = new Array(nodes.length);
    const visit = (index, parent) => {
      const world = multiply(parent, compose(nodes[index]));
      worlds[index] = world;
      for (const child of nodes[index].children) visit(child, world);
    };
    const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const child = new Set();
    for (const node of nodes) for (const index of node.children) child.add(index);
    nodes.forEach((_, index) => {
      if (!child.has(index)) visit(index, identity);
    });
    return worlds;
  }

  function compose(node) {
    const [x, y, z, w] = node.rotation;
    const [sx, sy, sz] = node.scale;
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    return new Float32Array([
      (1 - (yy + zz)) * sx,
      (xy + wz) * sx,
      (xz - wy) * sx,
      0,
      (xy - wz) * sy,
      (1 - (xx + zz)) * sy,
      (yz + wx) * sy,
      0,
      (xz + wy) * sz,
      (yz - wx) * sz,
      (1 - (xx + yy)) * sz,
      0,
      node.translation[0],
      node.translation[1],
      node.translation[2],
      1,
    ]);
  }

  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column += 1) {
      for (let row = 0; row < 4; row += 1) {
        out[column * 4 + row] =
          a[row] * b[column * 4] +
          a[4 + row] * b[column * 4 + 1] +
          a[8 + row] * b[column * 4 + 2] +
          a[12 + row] * b[column * 4 + 3];
      }
    }
    return out;
  }

  function frameCamera(model) {
    applyAnimation(model.nodes, model.channels, 0);
    const worlds = worldMatrices(model.nodes);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of model.meshes) {
      const world = worlds[mesh.node];
      const corners = [
        [mesh.min[0], mesh.min[1], mesh.min[2]],
        [mesh.max[0], mesh.min[1], mesh.min[2]],
        [mesh.min[0], mesh.max[1], mesh.min[2]],
        [mesh.max[0], mesh.max[1], mesh.min[2]],
        [mesh.min[0], mesh.min[1], mesh.max[2]],
        [mesh.max[0], mesh.min[1], mesh.max[2]],
        [mesh.min[0], mesh.max[1], mesh.max[2]],
        [mesh.max[0], mesh.max[1], mesh.max[2]],
      ];
      for (const corner of corners) {
        const x = world[0] * corner[0] + world[4] * corner[1] + world[8] * corner[2] + world[12];
        const y = world[1] * corner[0] + world[5] * corner[1] + world[9] * corner[2] + world[13];
        const z = world[2] * corner[0] + world[6] * corner[1] + world[10] * corner[2] + world[14];
        min[0] = Math.min(min[0], x);
        min[1] = Math.min(min[1], y);
        min[2] = Math.min(min[2], z);
        max[0] = Math.max(max[0], x);
        max[1] = Math.max(max[1], y);
        max[2] = Math.max(max[2], z);
      }
    }
    const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 || 1;
    const fov = (32 * Math.PI) / 180;
    const distance = (radius / Math.sin(fov / 2)) * 0.86;
    const eye = [center[0] + radius * 0.72, center[1] + radius * 0.38, center[2] + distance];
    const view = lookAt(eye, center, [0, 1, 0]);
    const projection = perspective(fov, 1, Math.max(0.05, distance - radius * 4), distance + radius * 6);
    return multiply(projection, view);
  }

  function lookAt(eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let length = Math.hypot(zx, zy, zz) || 1;
    zx /= length;
    zy /= length;
    zz /= length;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    length = Math.hypot(xx, xy, xz) || 1;
    xx /= length;
    xy /= length;
    xz /= length;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const range = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * range, -1,
      0, 0, 2 * far * near * range, 0,
    ]);
  }

  function hexToLinear(hex) {
    const match = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!match) return null;
    const value = parseInt(match[1], 16);
    return new Float32Array([((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255].map(toLinear));
  }

  function toLinear(channel) {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }

  function linkProgram(gl) {
    const vertex = compile(gl, gl.VERTEX_SHADER, `
      attribute vec3 aPos;
      attribute vec3 aNrm;
      uniform mat4 uMvp;
      uniform mat4 uModel;
      varying vec3 vN;
      void main() {
        vN = mat3(uModel) * aNrm;
        gl_Position = uMvp * vec4(aPos, 1.0);
      }
    `);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 vN;
      uniform vec3 uColor;
      void main() {
        vec3 n = normalize(vN);
        float shade = 0.32 + 0.74 * clamp(dot(n, normalize(vec3(0.35, 0.72, 0.9))), 0.0, 1.0);
        vec3 color = uColor * shade;
        gl_FragColor = vec4(pow(max(color, 0.0), vec3(0.4545)), 1.0);
      }
    `);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "aPos");
    gl.bindAttribLocation(program, 1, "aNrm");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("chat model shader failed");
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    return program;
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("chat model shader failed");
    return shader;
  }

  function uploadMesh(gl, program, mesh) {
    const positions = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    const normals = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normals);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    let indices = null;
    let count = mesh.positions.length / 3;
    if (mesh.indices) {
      indices = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      count = mesh.indices.length;
    }
    return { ...mesh, positions, normals, indices, count, program };
  }
})();
