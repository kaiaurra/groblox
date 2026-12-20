const MAX_SOURCE_VERTICES = 250_000;
const MAX_TRIANGLES = 35_000;

export function parseOBJ(source) {
  const positions = [], groups = [];
  let group = { name: '', vertices: [], indices: [], vertexMap: new Map() }, triangles = 0;
  const startGroup = name => {
    if (group.indices.length) groups.push(group);
    if (!group.indices.length && !group.vertices.length) group.name = name;
    else group = { name, vertices: [], indices: [], vertexMap: new Map() };
  };
  const lineError = (line, message) => { throw new Error(`OBJ line ${line}: ${message}`); };

  String(source).split(/\r?\n/).forEach((raw, lineIndex) => {
    const text = raw.trim();
    if (!text || text.startsWith('#')) return;
    const [command, ...args] = text.split(/\s+/);
    if (command === 'v') {
      if (args.length < 3) lineError(lineIndex + 1, 'vertex needs three coordinates.');
      const v = args.slice(0, 3).map(Number);
      if (!v.every(Number.isFinite)) lineError(lineIndex + 1, 'vertex coordinates must be finite numbers.');
      positions.push(v);
      if (positions.length > MAX_SOURCE_VERTICES) throw new Error('OBJ contains too many vertices (limit: 250,000).');
    } else if (command === 'o' || command === 'g') {
      startGroup(args.join(' ') || `Object ${groups.length + 1}`);
    } else if (command === 'f') {
      if (args.length < 3) lineError(lineIndex + 1, 'face needs at least three vertices.');
      const face = args.map(token => {
        const rawIndex = token.split('/')[0], parsed = Number(rawIndex);
        if (!rawIndex || !Number.isInteger(parsed) || parsed === 0) lineError(lineIndex + 1, 'face has an invalid vertex index.');
        const index = parsed > 0 ? parsed - 1 : positions.length + parsed;
        if (index < 0 || index >= positions.length) lineError(lineIndex + 1, 'face refers to a vertex that does not exist.');
        let local = group.vertexMap.get(index);
        if (local === undefined) {
          local = group.vertices.length;
          group.vertexMap.set(index, local);
          group.vertices.push(positions[index]);
        }
        return local;
      });
      triangles += face.length - 2;
      if (triangles > MAX_TRIANGLES) throw new Error('OBJ contains too many faces (limit: 35,000 triangles).');
      for (let i = 1; i < face.length - 1; i++) group.indices.push(face[0], face[i], face[i + 1]);
    }
  });
  if (group.indices.length) groups.push(group);
  if (!groups.length) throw new Error('No supported OBJ faces found. The file needs vertex (v) and face (f) data.');

  return groups.map((item, index) => {
    const bounds = [[Infinity, -Infinity], [Infinity, -Infinity], [Infinity, -Infinity]];
    item.vertices.forEach(v => v.forEach((value, axis) => {
      bounds[axis][0] = Math.min(bounds[axis][0], value);
      bounds[axis][1] = Math.max(bounds[axis][1], value);
    }));
    const center = bounds.map(([min, max]) => (min + max) / 2);
    const size = bounds.map(([min, max]) => max - min);
    const vertices = item.vertices.flatMap(v => v.map((value, axis) => {
      const extent = size[axis];
      return extent ? Math.round((value - center[axis]) / extent * 1e5) / 1e5 : 0;
    }));
    return {
      name: item.name || `Object ${index + 1}`,
      center,
      size,
      vertices,
      indices: item.indices
    };
  });
}

export function serializeOBJ(part) {
  if (!part || part.kind !== 'mesh' || !part.meshData) throw new Error('Select an imported mesh to export as OBJ.');
  const name = String(part.name || 'Mesh').replace(/[\r\n]/g, ' ').trim() || 'Mesh';
  const { vertices, indices } = part.meshData;
  const lines = [`o ${name}`];
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i] * part.w + part.x, y = vertices[i + 1] * part.h + part.y, z = vertices[i + 2] * part.d + part.z;
    lines.push(`v ${x.toFixed(5)} ${y.toFixed(5)} ${z.toFixed(5)}`);
  }
  for (let i = 0; i < indices.length; i += 3) lines.push(`f ${indices[i] + 1} ${indices[i + 1] + 1} ${indices[i + 2] + 1}`);
  return lines.join('\n') + '\n';
}
