const express = require('express');
const cors = require('cors');
const app = express();
const START_PORT = parseInt(process.env.PORT, 10) || 3000;

app.use(cors());
app.use(express.json());

const IDENTITY = {
  user_id: 'lavanyasaxena_06032006',
  email_id: 'lavanyasaxena0603@gmail.com',
  college_roll_number: 'RA2311003030438'
};

const BASE_RESPONSE = {
  ...IDENTITY,
  hierarchies: [],
  invalid_entries: [],
  duplicate_edges: [],
  summary: {
    total_trees: 0,
    total_cycles: 0,
    largest_tree_root: ''
  }
};

const EDGE_REGEX = /^[A-Z]->[A-Z]$/;

function isValidEdge(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!EDGE_REGEX.test(trimmed)) return false;
  const [from, to] = trimmed.split('->');
  return from !== to;
}

function getParsedEdge(value) {
  const [from, to] = value.trim().split('->');
  return { from, to };
}

function findWeakComponents(nodes, edges) {
  const neighbors = new Map();
  const addNeighbor = (a, b) => {
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    neighbors.get(a).add(b);
  };
  edges.forEach(({ from, to }) => {
    addNeighbor(from, to);
    addNeighbor(to, from);
  });
  nodes.forEach((node) => {
    if (!neighbors.has(node)) neighbors.set(node, new Set());
  });

  const visited = new Set();
  const components = [];

  for (const node of nodes) {
    if (visited.has(node)) continue;
    const stack = [node];
    const component = new Set();
    visited.add(node);
    while (stack.length) {
      const current = stack.pop();
      component.add(current);
      for (const neighbor of neighbors.get(current) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          stack.push(neighbor);
        }
      }
    }
    components.push(Array.from(component));
  }

  return components;
}

function buildTreeNode(node, adjacency) {
  const children = (adjacency.get(node) || []).slice().sort();
  const tree = {};
  children.forEach((child) => {
    tree[child] = buildTreeNode(child, adjacency);
  });
  return tree;
}

function hasCycleInComponent(componentNodes, adjacency) {
  const state = new Map();
  const componentSet = new Set(componentNodes);
  let foundCycle = false;

  function dfs(node) {
    if (foundCycle) return;
    state.set(node, 1);
    for (const neighbor of adjacency.get(node) || []) {
      if (!componentSet.has(neighbor)) continue;
      const neighborState = state.get(neighbor) || 0;
      if (neighborState === 1) {
        foundCycle = true;
        return;
      }
      if (neighborState === 0) dfs(neighbor);
    }
    state.set(node, 2);
  }

  componentNodes.forEach((node) => {
    if (foundCycle) return;
    if ((state.get(node) || 0) === 0) dfs(node);
  });

  return foundCycle;
}

function computeDepth(node, adjacency) {
  const children = adjacency.get(node) || [];
  if (!children.length) return 1;
  return 1 + Math.max(...children.map((child) => computeDepth(child, adjacency)));
}

function computeHierarchies(validEdges) {
  const nodes = new Set();
  const adjacency = new Map();
  const indegree = new Map();

  validEdges.forEach(({ from, to }) => {
    nodes.add(from);
    nodes.add(to);
    adjacency.set(from, (adjacency.get(from) || []).concat(to));
    indegree.set(to, (indegree.get(to) || 0) + 1);
    if (!indegree.has(from)) indegree.set(from, indegree.get(from) || 0);
  });

  const allNodes = Array.from(nodes);
  const weakComponents = findWeakComponents(allNodes, validEdges);
  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = '';
  let largestTreeDepth = 0;

  weakComponents.forEach((component) => {
    const componentSet = new Set(component);
    const componentEdges = validEdges.filter((edge) => componentSet.has(edge.from));
    const rootCandidates = component.filter((node) => (indegree.get(node) || 0) === 0).sort();
    const isCycle = hasCycleInComponent(component, adjacency);
    const root = rootCandidates.length ? rootCandidates[0] : component.slice().sort()[0];

    if (isCycle) {
      totalCycles += 1;
      hierarchies.push({ root, tree: {}, has_cycle: true });
      return;
    }

    const depth = computeDepth(root, adjacency);
    if (rootCandidates.length === 1 && componentEdges.length === component.length - 1) {
      const tree = { [root]: buildTreeNode(root, adjacency) };
      totalTrees += 1;
      if (depth > largestTreeDepth || (depth === largestTreeDepth && (!largestTreeRoot || root < largestTreeRoot))) {
        largestTreeDepth = depth;
        largestTreeRoot = root;
      }
      hierarchies.push({ root, tree, depth });
      return;
    }

    hierarchies.push({ root, tree: {}, depth });
  });

  return {
    hierarchies,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  };
}

app.post('/bfhl', (req, res) => {
  const { data } = req.body || {};
  const response = JSON.parse(JSON.stringify(BASE_RESPONSE));

  if (!Array.isArray(data)) {
    return res.json(response);
  }

  const seen = new Set();
  const validEdges = [];
  const childParent = new Map();

  for (const item of data) {
    if (!isValidEdge(item)) {
      response.invalid_entries.push(item);
      continue;
    }

    const edgeString = item.trim();
    if (seen.has(edgeString)) {
      if (!response.duplicate_edges.includes(edgeString)) {
        response.duplicate_edges.push(edgeString);
      }
      continue;
    }

    const { from, to } = getParsedEdge(edgeString);
    if (childParent.has(to)) {
      continue; // keep first parent only, ignore later parent assignment
    }

    seen.add(edgeString);
    childParent.set(to, from);
    validEdges.push({ from, to });
  }

  const computed = computeHierarchies(validEdges);
  response.hierarchies = computed.hierarchies;
  response.summary = computed.summary;

  return res.json(response);
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const nextPort = port === 3000 ? 4000 : port + 1;
      console.warn(`Port ${port} is busy, trying ${nextPort}`);
      startServer(nextPort);
      return;
    }

    console.error('Server failed to start:', err);
    process.exit(1);
  });
}

startServer(START_PORT);
