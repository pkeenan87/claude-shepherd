import { createRequire } from 'module'; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar2(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap2;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar2;
    exports.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path8) {
      const ctrl = callVisitor(key, node, visitor, path8);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path8, ctrl);
        return visit_(key, ctrl, visitor, path8);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path8 = Object.freeze(path8.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path8);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path8 = Object.freeze(path8.concat(node));
          const ck = visit_("key", node.key, visitor, path8);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path8);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path8) {
      const ctrl = await callVisitor(key, node, visitor, path8);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path8, ctrl);
        return visitAsync_(key, ctrl, visitor, path8);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path8 = Object.freeze(path8.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path8);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path8 = Object.freeze(path8.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path8);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path8);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path8) {
      if (typeof visitor === "function")
        return visitor(key, node, path8);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path8);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path8);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path8);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path8);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path8);
      return void 0;
    }
    function replaceNode(key, path8, node) {
      const parent = path8[path8.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path8, value) {
      let v = value;
      for (let i = path8.length - 1; i >= 0; --i) {
        const k = path8[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path8) => path8 == null || typeof path8 === "object" && !!path8[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path8, value) {
        if (isEmptyPath(path8))
          this.add(value);
        else {
          const [key, ...rest] = path8;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path8) {
        const [key, ...rest] = path8;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path8, keepScalar) {
        const [key, ...rest] = path8;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path8) {
        const [key, ...rest] = path8;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path8, value) {
        const [key, ...rest] = path8;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str += "\\x" + code.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir2 = doc.directives.toString(doc);
        if (dir2) {
          lines.push(dir2);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path8, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path8, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path8) {
        if (Collection.isEmptyPath(path8)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path8) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path8, keepScalar) {
        if (Collection.isEmptyPath(path8))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path8, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path8) {
        if (Collection.isEmptyPath(path8))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path8) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path8, value) {
        if (Collection.isEmptyPath(path8)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path8), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path8, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap2 = fc.start.source === "{";
      const fcName = isMap2 ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap2 ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap2 && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap2 && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap2 && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap2) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap2 ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + lm;
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path8) => {
      let item = cst;
      for (const [field, index] of path8) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path8) => {
      const parent = visit.itemAtPath(cst, path8.slice(0, -1));
      const field = path8[path8.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path8, item, visitor) {
      let ctrl = visitor(item, path8);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path8.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path8);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path8) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar2 = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar2;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument2(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse3(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument2(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse3;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument2;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// src/cli/shepherd-config-main.ts
import { readFileSync as readFileSync6 } from "node:fs";
import path7 from "node:path";
import { fileURLToPath } from "node:url";

// src/cli/shepherd-config.ts
var import_yaml2 = __toESM(require_dist(), 1);
import { createHash } from "node:crypto";
import { execFile as execFile2, execFileSync } from "node:child_process";
import { existsSync as existsSync4, readdirSync as readdirSync4, readFileSync as readFileSync5 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import path6 from "node:path";
import { promisify as promisify2 } from "node:util";

// src/domain.ts
function ticketDifficulty(ticket) {
  return ticket.difficulty ?? "medium";
}
var THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
var WorkflowError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "WorkflowError";
    this.code = code;
  }
};

// src/agents.ts
var BUILTIN_AGENTS = {
  claude: { run: ["claude", "--permission-mode", "auto"], modelFlag: "--model" },
  codex: { run: ["codex", "--no-daemon", "--approve-for-me"], modelFlag: "-m" },
  "cursor-agent": { run: ["cursor-agent", "--auto-review", "--trust"], modelFlag: "--model", billing: "subscription" },
  grok: { run: ["grok", "--permission-mode", "auto"], modelFlag: "-m" },
  agy: { run: ["agy", "--mode", "auto"], modelFlag: "--model" },
  gemini: { run: ["gemini", "--approval-mode", "auto_edit"], modelFlag: "-m" },
  opencode: { run: ["opencode"], modelFlag: "--model" }
};
var AGENT_PREFIX = "agent:";
var AGENT_PROVIDER = "agent";
function ranModelText(provider, id) {
  return provider === AGENT_PROVIDER ? `${AGENT_PREFIX}${id}` : `${provider}/${id}`;
}
var AGENT_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;
function parseModelRef(value) {
  const slash = value.indexOf("/");
  if (slash <= 0 || slash === value.length - 1 || /\s/.test(value)) return void 0;
  return { provider: value.slice(0, slash), id: value.slice(slash + 1) };
}
function agentTable(config) {
  const out = { ...BUILTIN_AGENTS };
  for (const [name, def] of Object.entries(config.agents ?? {})) out[name] = { ...out[name], ...def };
  return out;
}
function bad(text, why) {
  throw new WorkflowError("CONFIG_INVALID", `"${text}" ${why}`);
}
function parseTicketModel(text, config = {}, options = {}) {
  const value = text.trim();
  if (value === "") throw new WorkflowError("CONFIG_INVALID", "A model must not be empty. Use provider/id or agent:<name>.");
  if (value.startsWith(AGENT_PREFIX)) {
    const rest = value.slice(AGENT_PREFIX.length);
    const slash = rest.indexOf("/");
    const name = slash < 0 ? rest : rest.slice(0, slash);
    const model = slash < 0 ? void 0 : rest.slice(slash + 1);
    if (!AGENT_NAME.test(name)) bad(value, "must be agent:<name> or agent:<name>/<model>");
    const known = agentTable(config);
    if (!options.anyAgent && !known[name]) bad(value, `names an unknown agent. Known agents: ${Object.keys(known).join(", ")}; add your own under agents.`);
    if (model !== void 0 && (model === "" || /\s/.test(model))) bad(value, "has an empty model or one with whitespace");
    if (!options.anyAgent && model !== void 0 && !known[name].modelFlag) bad(value, `names a model, but the ${name} agent has no modelFlag`);
    return { kind: "agent", name, ...model !== void 0 ? { model } : {} };
  }
  let ref = value;
  let thinking;
  const colon = value.lastIndexOf(":");
  if (colon > 0) {
    const suffix = value.slice(colon + 1);
    if (THINKING_LEVELS.includes(suffix)) {
      thinking = suffix;
      ref = value.slice(0, colon);
    }
  }
  const parsed = parseModelRef(ref);
  if (!parsed) bad(value, "must be provider/id (for example anthropic/claude-sonnet-5-5), or agent:<name>");
  return { kind: "pi", provider: parsed.provider, id: parsed.id, ...thinking ? { thinking } : {} };
}
function ticketModelProblem(text, config = {}, options = {}) {
  try {
    parseTicketModel(text, config, options);
    return void 0;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
function modelText(model) {
  return model.kind === "pi" ? `${model.provider}/${model.id}` : `${AGENT_PREFIX}${model.name}${model.model ? `/${model.model}` : ""}`;
}

// src/agent-models.ts
import { execFile } from "node:child_process";
import { readFileSync as readFileSync4 } from "node:fs";
import path4 from "node:path";
import { promisify } from "node:util";

// src/config.ts
var import_yaml = __toESM(require_dist(), 1);
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

// src/pricing-defaults.ts
var DEFAULT_PRICING = [
  // Anthropic (Claude 5.6 / 5.5 / Fable 5.2 + 2026 prior-gen fallbacks)
  { provider: "anthropic", model: "claude-haiku-5-5", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0.1, outputPerMillionUsd: 0.5, cacheReadPerMillionUsd: 0.01, cacheWritePerMillionUsd: 0.125, cacheWrite1hPerMillionUsd: 0.2 },
  { provider: "anthropic", model: "claude-sonnet-5-6", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1, cacheWritePerMillionUsd: 2.5, cacheWrite1hPerMillionUsd: 4 },
  { provider: "anthropic", model: "claude-opus-5-6", effectiveFrom: "2026-01-01", inputPerMillionUsd: 4, outputPerMillionUsd: 20, cacheReadPerMillionUsd: 0.2, cacheWritePerMillionUsd: 5, cacheWrite1hPerMillionUsd: 8 },
  { provider: "anthropic", model: "claude-sonnet-5-5", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1, cacheWritePerMillionUsd: 2.5, cacheWrite1hPerMillionUsd: 4 },
  { provider: "anthropic", model: "claude-opus-5-5", effectiveFrom: "2026-01-01", inputPerMillionUsd: 4, outputPerMillionUsd: 20, cacheReadPerMillionUsd: 0.2, cacheWritePerMillionUsd: 5, cacheWrite1hPerMillionUsd: 8 },
  { provider: "anthropic", model: "claude-fable-5-2", effectiveFrom: "2026-01-01", inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.2, cacheWritePerMillionUsd: 10, cacheWrite1hPerMillionUsd: 16 },
  { provider: "anthropic", model: "claude-opus-4-6", effectiveFrom: "2026-01-01", inputPerMillionUsd: 5, outputPerMillionUsd: 25, cacheReadPerMillionUsd: 0.5, cacheWritePerMillionUsd: 6.25, cacheWrite1hPerMillionUsd: 10 },
  { provider: "anthropic", model: "claude-sonnet-4-6", effectiveFrom: "2026-01-01", inputPerMillionUsd: 3, outputPerMillionUsd: 15, cacheReadPerMillionUsd: 0.3, cacheWritePerMillionUsd: 3.75, cacheWrite1hPerMillionUsd: 6 },
  { provider: "anthropic", model: "claude-haiku-4-5", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 5, cacheReadPerMillionUsd: 0.1, cacheWritePerMillionUsd: 1.25, cacheWrite1hPerMillionUsd: 2 },
  // Per-request tiers: the transcript parsers tag the model id (`tierModelId`), so each tier is a row of its own.
  // Haiku 5.5 with a prompt over 100k tokens, and fast mode.
  { provider: "anthropic", model: "claude-haiku-5-5[long]", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0.5, outputPerMillionUsd: 2.5, cacheReadPerMillionUsd: 0.05, cacheWritePerMillionUsd: 0.625, cacheWrite1hPerMillionUsd: 1 },
  { provider: "anthropic", model: "claude-opus-5-6[fast]", effectiveFrom: "2026-01-01", inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.4, cacheWritePerMillionUsd: 10, cacheWrite1hPerMillionUsd: 16 },
  { provider: "anthropic", model: "claude-opus-5-5[fast]", effectiveFrom: "2026-01-01", inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.4, cacheWritePerMillionUsd: 10, cacheWrite1hPerMillionUsd: 16 },
  { provider: "anthropic", model: "claude-fable-5-2[fast]", effectiveFrom: "2026-01-01", inputPerMillionUsd: 16, outputPerMillionUsd: 80, cacheReadPerMillionUsd: 0.4, cacheWritePerMillionUsd: 20, cacheWrite1hPerMillionUsd: 32 },
  // OpenAI / Codex (GPT-6 family + GPT-5.4 / Codex)
  { provider: "openai", model: "gpt-6.3-astra", effectiveFrom: "2026-01-01", inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.4, cacheWritePerMillionUsd: 10 },
  { provider: "openai", model: "gpt-6.2-astra", effectiveFrom: "2026-01-01", inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.4 },
  { provider: "openai", model: "gpt-6-astra", effectiveFrom: "2026-01-01", inputPerMillionUsd: 10, outputPerMillionUsd: 50, cacheReadPerMillionUsd: 1 },
  { provider: "openai", model: "gpt-6.2-sol", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1 },
  { provider: "openai", model: "gpt-6.1-sol", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1 },
  { provider: "openai", model: "gpt-6-sol", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1 },
  { provider: "openai", model: "gpt-6.1-terra", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 5, cacheReadPerMillionUsd: 0.05 },
  { provider: "openai", model: "gpt-6-luna", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0.1, outputPerMillionUsd: 0.5, cacheReadPerMillionUsd: 0.01 },
  { provider: "openai", model: "gpt-5.6-sol", effectiveFrom: "2026-01-01", inputPerMillionUsd: 5, outputPerMillionUsd: 30, cacheReadPerMillionUsd: 0.5 },
  { provider: "openai", model: "gpt-5.6-terra", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 12, cacheReadPerMillionUsd: 0.2 },
  { provider: "openai", model: "gpt-5.6-luna", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0.2, outputPerMillionUsd: 1.2, cacheReadPerMillionUsd: 0.02 },
  { provider: "openai", model: "gpt-5.4", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2.5, outputPerMillionUsd: 15, cacheReadPerMillionUsd: 0.25 },
  { provider: "openai", model: "gpt-5.3-codex", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.75, outputPerMillionUsd: 14, cacheReadPerMillionUsd: 0.175 },
  // Google / Gemini / Antigravity (Gemini 4 element lineup + Dec 1, 2026 Argon/Carbon standard rate rollover)
  { provider: "google", model: "gemini-4-neon", effectiveFrom: "2026-01-01", inputPerMillionUsd: 3, outputPerMillionUsd: 15, cacheReadPerMillionUsd: 0.15 },
  { provider: "google", model: "gemini-helium", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.5, outputPerMillionUsd: 7.5, cacheReadPerMillionUsd: 0.075 },
  { provider: "google", model: "gemini-4-hydrogen", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.5, outputPerMillionUsd: 7.5, cacheReadPerMillionUsd: 0.075 },
  { provider: "google", model: "gemini-4-argon", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1 },
  { provider: "google", model: "gemini-4-argon", effectiveFrom: "2026-12-01", inputPerMillionUsd: 4, outputPerMillionUsd: 20, cacheReadPerMillionUsd: 0.2 },
  { provider: "google", model: "gemini-4-carbon", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.1 },
  { provider: "google", model: "gemini-4-carbon", effectiveFrom: "2026-12-01", inputPerMillionUsd: 4, outputPerMillionUsd: 20, cacheReadPerMillionUsd: 0.2 },
  { provider: "google", model: "gemini-2.5-pro", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.25, outputPerMillionUsd: 10, cacheReadPerMillionUsd: 0.125 },
  { provider: "google", model: "gemini-2.5-flash", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0.3, outputPerMillionUsd: 2.5, cacheReadPerMillionUsd: 0.03 },
  // xAI / Grok 4 family
  { provider: "xai", model: "grok-4.7", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 6, cacheReadPerMillionUsd: 0.5 },
  { provider: "xai", model: "grok-4.6", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 6, cacheReadPerMillionUsd: 0.5 },
  { provider: "xai", model: "grok-4.5", effectiveFrom: "2026-01-01", inputPerMillionUsd: 2, outputPerMillionUsd: 6, cacheReadPerMillionUsd: 0.3 },
  { provider: "xai", model: "grok-4.3", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.25, outputPerMillionUsd: 2.5, cacheReadPerMillionUsd: 0.2 },
  { provider: "xai", model: "grok-4.20", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1.25, outputPerMillionUsd: 2.5, cacheReadPerMillionUsd: 0.2 },
  { provider: "xai", model: "grok-code-fast", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 2, cacheReadPerMillionUsd: 0.2 },
  { provider: "xai", model: "grok-build-0.1", effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 2, cacheReadPerMillionUsd: 0.2 },
  // Cursor first-party included models (subscription pool, $0 incremental API fee)
  { provider: "cursor", model: "composer-2", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0, outputPerMillionUsd: 0, cacheReadPerMillionUsd: 0 },
  { provider: "cursor", model: "composer-1", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0, outputPerMillionUsd: 0, cacheReadPerMillionUsd: 0 },
  { provider: "cursor", model: "cursor-small", effectiveFrom: "2026-01-01", inputPerMillionUsd: 0, outputPerMillionUsd: 0, cacheReadPerMillionUsd: 0 }
];
var ALIASES = {
  // Anthropic CLI aliases, as Claude Code 2.1.346 resolves them (opus and sonnet are still 5.5; 5.6 is chosen by its full id)
  opus: "claude-opus-5-5",
  best: "claude-opus-5-5",
  sonnet: "claude-sonnet-5-5",
  opusplan: "claude-sonnet-5-5",
  haiku: "claude-haiku-5-5",
  fable: "claude-fable-5-2",
  "claude-fable": "claude-fable-5-2",
  "claude-fable-5": "claude-fable-5-2",
  // OpenAI / Codex shorthand
  astra: "gpt-6.3-astra",
  sol: "gpt-6.2-sol",
  luna: "gpt-6-luna",
  terra: "gpt-6.1-terra",
  // Google / AGY shorthand
  argon: "gemini-4-argon",
  carbon: "gemini-4-carbon",
  neon: "gemini-4-neon",
  hydrogen: "gemini-4-hydrogen",
  // Google's id for Helium has no "4", unlike its siblings.
  helium: "gemini-helium",
  "gemini-4-helium": "gemini-helium"
};
var TIER_TAG = /\[(?:long|fast)\]$/;
function isTierModelId(model) {
  return TIER_TAG.test(model);
}
function canonicalModelId(provider, model) {
  let clean = model.trim().toLowerCase();
  const tag = TIER_TAG.exec(clean)?.[0];
  if (tag) return `${canonicalModelId(provider, clean.slice(0, -tag.length))}${tag}`;
  clean = clean.replace(/\[optimize_for=[^\]]*\]/g, "").trim();
  clean = clean.replace(/\s+/g, "-");
  if (clean.startsWith("cursor-") && clean !== "cursor-small") clean = clean.slice("cursor-".length);
  clean = clean.replace(/-(?:20\d{2}-?\d{2}-?\d{2})$/, "");
  clean = clean.replace(/-(?:high|medium|low|xhigh|max|thinking)$/, "");
  const aliased = ALIASES[clean];
  if (aliased) return aliased;
  if (provider === "anthropic" || clean.startsWith("claude-")) {
    clean = clean.replace(/^(claude-[a-z]+-\d+)\.(\d+)$/, "$1-$2");
  }
  return clean;
}
function inferProviderForModel(rawModel) {
  const lower = rawModel.trim().toLowerCase();
  const canonical = canonicalModelId("", rawModel);
  const cursorPrefixed = lower.startsWith("cursor-") || lower.startsWith("composer");
  if (canonical.startsWith("claude-")) return { provider: "anthropic", model: canonical, firstPartyCursor: false };
  if (canonical.startsWith("gpt-") || canonical.startsWith("o3") || canonical.startsWith("o4") || canonical.includes("codex")) {
    return { provider: "openai", model: canonical, firstPartyCursor: false };
  }
  if (canonical.startsWith("gemini-")) return { provider: "google", model: canonical, firstPartyCursor: false };
  if (canonical.startsWith("grok-")) return { provider: "xai", model: canonical, firstPartyCursor: cursorPrefixed };
  if (lower.startsWith("composer")) return { provider: "cursor", model: canonical, firstPartyCursor: true };
  return { provider: "cursor", model: canonical || lower || "unknown", firstPartyCursor: cursorPrefixed };
}
var AGENT_DEFAULT_PROVIDER = {
  claude: "anthropic",
  codex: "openai",
  agy: "google",
  gemini: "google",
  grok: "xai"
};

// src/redact.ts
var KEY_WORD = String.raw`(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|refresh(?:[_-]?token)?|credentials?|private[_-]?key|access[_-]?key)`;
var PATTERNS = [
  // PEM private keys, including truncated blocks with no END line.
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----|$)/g,
  /(?<![A-Za-z0-9])sk-ant-[A-Za-z0-9_-]{8,}/g,
  /(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{8,}/g,
  /(?<![A-Za-z0-9])gh[pousr]_[A-Za-z0-9_]{10,}/g,
  /(?<![A-Za-z0-9])github_pat_[A-Za-z0-9_]{10,}/g,
  /(?<![A-Za-z0-9])npm_[A-Za-z0-9]{20,}/g,
  /(?<![A-Za-z0-9])hf_[A-Za-z0-9]{20,}/g,
  /(?<![A-Za-z0-9])glpat-[A-Za-z0-9_-]{16,}/g,
  /(?<![A-Za-z0-9])xapp-[A-Za-z0-9-]{16,}/g,
  /(?<![A-Za-z0-9])pypi-[A-Za-z0-9_-]{20,}/g,
  /(?<![A-Za-z0-9])xox[baprs]-[A-Za-z0-9-]{10,}/g,
  /(?<![A-Za-z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Za-z0-9])/g,
  /(?<![A-Za-z0-9])AIza[0-9A-Za-z_-]{35}/g,
  /(?<![A-Za-z0-9])ya29\.[0-9A-Za-z_-]{20,}/g,
  // JWTs: header.payload.signature (signature may be empty for unsigned tokens).
  /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{5,}\.eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g,
  // Azure SAS signature and storage / service bus connection string secrets.
  /(?<![A-Za-z0-9_])sig=[A-Za-z0-9%+/=_-]{8,}/g,
  /(?<![A-Za-z0-9_])(?:AccountKey|SharedAccessKey|SharedAccessSignature)\s*=\s*[^;\s"']+/gi,
  // Authorization headers of any scheme, and bare bearer tokens.
  /\bAuthorization\s*[:=]\s*["']?(?:Bearer|Basic|Token)\s+[^\s"',}]+/gi,
  /\bBearer\s+[A-Za-z0-9\-._~+/]{16,}=*/gi,
  // Credentials embedded in URLs: scheme://user:pass@host
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@"']+:[^\s@/"']+@/gi
];
var KEY_VALUE = new RegExp(String.raw`(?<![A-Za-z0-9])(["']?[A-Za-z0-9_.-]{0,40}${KEY_WORD}["']?\s*[:=]\s*)(?:"([^"\r\n]*)|'([^'\r\n]*)|([^\s"',}]+))`, "gi");
function isNotLiteral(value) {
  const bare = value.replace(/;+$/, "");
  if (/^[{[($]/.test(bare)) return true;
  if (/^(?:process\.env|env\.|os\.environ|import\.meta\.env)/i.test(bare)) return true;
  if (/^(?:null|true|false|undefined)$/i.test(bare) || /^-?\d+(?:\.\d+)?$/.test(bare)) return true;
  return /^[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*\(/.test(bare);
}
function replacement(match) {
  const url = /^([a-z][a-z0-9+.-]*:\/\/)[^\s:/@"']+:[^\s@/"']+@$/i.exec(match);
  return url ? `${url[1]}[REDACTED]@` : "[REDACTED]";
}
function redact(value) {
  let next = value;
  for (const pattern of PATTERNS) {
    pattern.lastIndex = 0;
    next = next.replace(pattern, replacement);
  }
  KEY_VALUE.lastIndex = 0;
  return next.replace(KEY_VALUE, (match, _key, dq, sq, bare) => {
    if (bare !== void 0) return isNotLiteral(bare) ? match : "[REDACTED]";
    const quoted = dq ?? sq ?? "";
    if (quoted === "") return match;
    return "[REDACTED]";
  });
}
function containsSecret(value) {
  return redact(value) !== value;
}
function redactUnknown(value, seen = /* @__PURE__ */ new WeakSet()) {
  if (typeof value === "string") return redact(value);
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return "[Circular]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((item) => redactUnknown(item, seen));
  const out = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = redactUnknown(inner, seen);
  }
  return out;
}

// src/config.ts
var MODEL_KEYS = ["low", "medium", "high", "review"];
function normalizeReviewerSpec(spec) {
  return typeof spec === "string" ? { model: spec } : { model: spec.model, ...spec.name ? { name: spec.name } : {}, ...spec.focus ? { focus: spec.focus } : {} };
}
var DEFAULT_UNKNOWN_CALL_USD = 0.05;
var DEFAULT_MODELS = {
  low: "agent:claude/haiku",
  medium: "agent:claude/sonnet",
  high: "agent:claude/opus",
  review: "agent:claude/opus"
};
var DEFAULTS = {
  workspaceDir: ".shepherd",
  models: DEFAULT_MODELS,
  agents: {},
  routing: { maxEscalations: 2, maxTicketTurns: 100 },
  build: { visibleTabs: false },
  branchPrefix: "shepherd",
  budgets: { taskUsd: 20, dailyUsd: 75, softWarningRatio: 0.8, unknownCallUsd: DEFAULT_UNKNOWN_CALL_USD, idleWarnMinutes: 60, idleWarnTokens: 1e5, idleAction: "warn" },
  checks: [],
  setup: [],
  review: { model: true, tickets: "auto", timeoutMs: 3e5 },
  advisor: { plan: true },
  pricing: [...DEFAULT_PRICING]
};
var KNOWN_KEYS = {
  models: MODEL_KEYS,
  local: ["baseUrl", "apiKeyEnv", "models"],
  agents: void 0,
  budgets: ["taskUsd", "dailyUsd", "softWarningRatio", "unknownCallUsd", "idleWarnMinutes", "idleWarnTokens", "idleAction", "timeZone"],
  pricing: void 0,
  review: ["model", "tickets", "timeoutMs", "reviewers", "highRiskReviewers"],
  advisor: ["model", "plan"],
  checks: void 0,
  setup: void 0,
  build: ["visibleTabs"],
  worktree: ["default", "dir"],
  branchPrefix: void 0,
  workspaceDir: void 0,
  routing: ["maxEscalations", "maxTicketTurns"]
};
var USER_ONLY_SECTIONS = ["local", "agents", "pricing", "workspaceDir", "worktree"];
var CONFIG_DOCS = "docs/configuration.md";
function isRecord(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function assertNoSecrets(value, where) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (containsSecret(text)) {
    throw new WorkflowError("CONFIG_SECRET", `${where} contains a secret. Keep credentials out of YAML.`);
  }
}
function invalid(where, field, message) {
  throw new WorkflowError("CONFIG_INVALID", `${where}: ${field} ${message}`);
}
function checkNumber(section2, key, where, rule, prefix) {
  const value = section2[key];
  if (value === void 0) return;
  const field = `${prefix}.${key}`;
  if (typeof value !== "number" || !Number.isFinite(value)) invalid(where, field, "must be a finite number");
  if (rule.integer && !Number.isInteger(value)) invalid(where, field, "must be an integer");
  if (rule.min !== void 0 && value < rule.min) invalid(where, field, `must be >= ${rule.min}`);
  if (rule.exclusiveMin !== void 0 && value <= rule.exclusiveMin) invalid(where, field, `must be > ${rule.exclusiveMin}`);
  if (rule.max !== void 0 && value > rule.max) invalid(where, field, `must be <= ${rule.max}`);
}
function section(raw, key, where) {
  const value = raw[key];
  if (value === void 0 || value === null) return void 0;
  if (!isRecord(value)) invalid(where, key, "must be a mapping");
  return value;
}
function stringArray(value, field, where) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim() === "")) {
    invalid(where, field, "must be a list of non-empty strings");
  }
  return value;
}
function normalizeEffectiveFrom(value) {
  let text;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return void 0;
    text = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    text = value.trim();
  } else {
    return void 0;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return void 0;
  const parsed = /* @__PURE__ */ new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) return void 0;
  return text;
}
function normalizePricing(value, where) {
  if (value === void 0 || value === null) return [];
  if (!Array.isArray(value)) invalid(where, "pricing", "must be a list");
  const seen = /* @__PURE__ */ new Set();
  return value.flatMap((item, index) => {
    const field = `pricing[${index}]`;
    if (!isRecord(item)) invalid(where, field, "must be a mapping");
    if (typeof item.provider !== "string" || item.provider === "") invalid(where, `${field}.provider`, "must be a non-empty string");
    if (typeof item.model !== "string" || item.model === "") invalid(where, `${field}.model`, "must be a non-empty string");
    const effectiveFrom = normalizeEffectiveFrom(item.effectiveFrom);
    if (!effectiveFrom) invalid(where, `${field}.effectiveFrom`, "must be a valid date in YYYY-MM-DD format");
    for (const key2 of ["inputPerMillionUsd", "outputPerMillionUsd"]) {
      if (typeof item[key2] !== "number" || !Number.isFinite(item[key2]) || item[key2] < 0) {
        invalid(where, `${field}.${key2}`, "must be a finite number >= 0");
      }
    }
    for (const key2 of ["cacheReadPerMillionUsd", "cacheWritePerMillionUsd", "cacheWrite1hPerMillionUsd"]) {
      if (item[key2] !== void 0 && (typeof item[key2] !== "number" || !Number.isFinite(item[key2]) || item[key2] < 0)) {
        invalid(where, `${field}.${key2}`, "must be a finite number >= 0");
      }
    }
    const key = `${item.provider}\0${item.model}\0${effectiveFrom}`;
    if (seen.has(key)) invalid(where, field, `duplicates another row for ${item.provider}/${item.model} effective ${effectiveFrom}`);
    seen.add(key);
    return [{ ...item, effectiveFrom }];
  });
}
function parseUrl(value) {
  if (/\s/.test(value)) return void 0;
  try {
    return new URL(value);
  } catch {
    return void 0;
  }
}
function isHttpsUrl(value) {
  const url = parseUrl(value);
  return !!url && url.protocol === "https:" && url.hostname !== "" && url.username === "" && url.password === "";
}
function isLoopbackHost(hostname) {
  return hostname === "localhost" || hostname === "[::1]" || /^127(\.\d{1,3}){3}$/.test(hostname);
}
function isLoopbackHttpUrl(value) {
  const url = parseUrl(value);
  return !!url && url.protocol === "http:" && url.username === "" && url.password === "" && isLoopbackHost(url.hostname);
}
var AGENT_KEYS = /* @__PURE__ */ new Set(["run", "modelFlag", "billing", "routingFeePerMillionUsd"]);
function normalizeAgents(value, where) {
  if (value === void 0 || value === null) return void 0;
  if (!isRecord(value)) invalid(where, "agents", "must be a mapping of agent names");
  const out = {};
  for (const [name, def] of Object.entries(value)) {
    const field = `agents.${name}`;
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) invalid(where, field, "is not a valid agent name (letters, digits, - and _)");
    if (!isRecord(def)) invalid(where, field, "must be a mapping with run (and optionally modelFlag, billing, routingFeePerMillionUsd)");
    for (const key of Object.keys(def)) if (!AGENT_KEYS.has(key)) invalid(where, `${field}.${key}`, "is not a known key (run, modelFlag, billing, routingFeePerMillionUsd)");
    const builtin = BUILTIN_AGENTS[name];
    const run = def.run !== void 0 ? stringArray(def.run, `${field}.run`, where) : builtin ? [...builtin.run] : stringArray(def.run, `${field}.run`, where);
    if (run.length === 0) invalid(where, `${field}.run`, "must name the program to run");
    if (def.modelFlag !== void 0 && (typeof def.modelFlag !== "string" || !def.modelFlag.startsWith("-"))) invalid(where, `${field}.modelFlag`, "must be a flag such as --model");
    if (def.billing !== void 0 && def.billing !== "api" && def.billing !== "subscription") invalid(where, `${field}.billing`, 'must be "api" or "subscription"');
    if (def.routingFeePerMillionUsd !== void 0 && (typeof def.routingFeePerMillionUsd !== "number" || !Number.isFinite(def.routingFeePerMillionUsd) || def.routingFeePerMillionUsd < 0)) {
      invalid(where, `${field}.routingFeePerMillionUsd`, "must be a finite number >= 0");
    }
    const modelFlag = def.modelFlag !== void 0 ? def.modelFlag : builtin?.modelFlag;
    out[name] = {
      run,
      ...modelFlag !== void 0 ? { modelFlag } : {},
      ...def.billing !== void 0 ? { billing: def.billing } : {},
      ...def.routingFeePerMillionUsd !== void 0 ? { routingFeePerMillionUsd: def.routingFeePerMillionUsd } : {}
    };
  }
  return out;
}
function normalizeLocal(value, where) {
  if (value === void 0 || value === null) return void 0;
  if (!isRecord(value)) invalid(where, "local", "must be a mapping");
  if (typeof value.baseUrl !== "string" || value.baseUrl === "") invalid(where, "local.baseUrl", "is required (the server's OpenAI-compatible URL)");
  if (!isHttpsUrl(value.baseUrl) && !isLoopbackHttpUrl(value.baseUrl)) invalid(where, "local.baseUrl", "must be an https URL, or http only for localhost");
  if (value.apiKeyEnv !== void 0 && (typeof value.apiKeyEnv !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value.apiKeyEnv))) {
    invalid(where, "local.apiKeyEnv", "must be an environment variable name");
  }
  if (!Array.isArray(value.models) || value.models.length === 0) invalid(where, "local.models", "must be a non-empty list of { id, contextWindow }");
  const seen = /* @__PURE__ */ new Set();
  const models = value.models.map((item, index) => {
    const field = `local.models[${index}]`;
    if (!isRecord(item)) invalid(where, field, "must be a mapping");
    for (const key of Object.keys(item)) if (key !== "id" && key !== "contextWindow" && key !== "maxTokens") invalid(where, `${field}.${key}`, "is not a known key (id, contextWindow, maxTokens)");
    if (typeof item.id !== "string" || item.id.trim() === "" || /\s/.test(item.id)) invalid(where, `${field}.id`, "must be a non-empty string without spaces");
    if (seen.has(item.id)) invalid(where, `${field}.id`, `duplicates ${item.id}`);
    seen.add(item.id);
    if (typeof item.contextWindow !== "number" || !Number.isInteger(item.contextWindow) || item.contextWindow < 4096) invalid(where, `${field}.contextWindow`, "must be an integer of at least 4096 (what the server runs)");
    if (item.maxTokens !== void 0 && (typeof item.maxTokens !== "number" || !Number.isInteger(item.maxTokens) || item.maxTokens < 1024)) invalid(where, `${field}.maxTokens`, "must be an integer of at least 1024");
    return { id: item.id, contextWindow: item.contextWindow, ...item.maxTokens !== void 0 ? { maxTokens: item.maxTokens } : {} };
  });
  return { baseUrl: value.baseUrl, ...value.apiKeyEnv !== void 0 ? { apiKeyEnv: value.apiKeyEnv } : {}, models };
}
function unknownKeys(raw) {
  const out = [];
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in KNOWN_KEYS)) {
      out.push(key);
      continue;
    }
    const inner = KNOWN_KEYS[key];
    if (inner && isRecord(value)) {
      for (const name of Object.keys(value)) if (!inner.includes(name)) out.push(`${key}.${name}`);
    }
  }
  return out;
}
function normalizeRaw(input, where, ignored) {
  if (!isRecord(input)) throw new WorkflowError("CONFIG_INVALID", `${where} must be a mapping`);
  assertNoSecrets(input, where);
  const out = {};
  for (const name of unknownKeys(input)) ignored.add(name);
  for (const [key, value] of Object.entries(input)) {
    if (!(key in KNOWN_KEYS) || value === void 0 || value === null) continue;
    const inner = KNOWN_KEYS[key];
    out[key] = inner && isRecord(value) ? Object.fromEntries(Object.entries(value).filter(([name]) => inner.includes(name))) : value;
  }
  const models = section(out, "models", where);
  if (models) {
    for (const [key, value] of Object.entries(models)) {
      if (typeof value !== "string") invalid(where, `models.${key}`, "must be provider/id or agent:<name>");
      const problem = ticketModelProblem(value, { agents: void 0 }, { anyAgent: true });
      if (problem) invalid(where, `models.${key}`, `is not valid: ${problem}`);
    }
  }
  const routing = section(out, "routing", where);
  if (routing) {
    checkNumber(routing, "maxEscalations", where, { min: 0, integer: true }, "routing");
    checkNumber(routing, "maxTicketTurns", where, { min: 5, integer: true }, "routing");
  }
  if (out.branchPrefix !== void 0 && (typeof out.branchPrefix !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(out.branchPrefix) || out.branchPrefix.endsWith("/") || out.branchPrefix.includes(".."))) {
    invalid(where, "branchPrefix", "must be a plain branch-name prefix such as shepherd");
  }
  if (out.workspaceDir !== void 0 && (typeof out.workspaceDir !== "string" || out.workspaceDir.trim() === "")) invalid(where, "workspaceDir", "must be a non-empty path");
  const buildSection = section(out, "build", where);
  if (buildSection && buildSection.visibleTabs !== void 0 && typeof buildSection.visibleTabs !== "boolean") invalid(where, "build.visibleTabs", "must be a boolean");
  const worktreeSection = section(out, "worktree", where);
  if (worktreeSection) {
    if (worktreeSection.default !== void 0 && worktreeSection.default !== "ask" && worktreeSection.default !== "always" && worktreeSection.default !== "never") {
      invalid(where, "worktree.default", 'must be "ask", "always", or "never"');
    }
    if (worktreeSection.dir !== void 0 && (typeof worktreeSection.dir !== "string" || worktreeSection.dir.trim() === "")) {
      invalid(where, "worktree.dir", "must be a non-empty path");
    }
  }
  const budgets = section(out, "budgets", where);
  if (budgets) {
    for (const key of ["taskUsd", "dailyUsd"]) checkNumber(budgets, key, where, { exclusiveMin: 0 }, "budgets");
    checkNumber(budgets, "softWarningRatio", where, { min: 0, max: 1 }, "budgets");
    checkNumber(budgets, "unknownCallUsd", where, { min: 0 }, "budgets");
    for (const key of ["idleWarnMinutes", "idleWarnTokens"]) checkNumber(budgets, key, where, { min: 0, integer: true }, "budgets");
    if (budgets.idleAction !== void 0 && budgets.idleAction !== "warn" && budgets.idleAction !== "block" && budgets.idleAction !== "off") {
      invalid(where, "budgets.idleAction", 'must be "warn", "block", or "off"');
    }
    if (budgets.timeZone !== void 0) {
      if (typeof budgets.timeZone !== "string" || budgets.timeZone.trim() === "") invalid(where, "budgets.timeZone", "must be an IANA timezone name such as America/New_York");
      try {
        new Intl.DateTimeFormat("en-CA", { timeZone: budgets.timeZone });
      } catch {
        invalid(where, "budgets.timeZone", `is not a valid IANA timezone (${budgets.timeZone})`);
      }
    }
  }
  for (const key of ["checks", "setup"]) {
    const list = out[key];
    if (list === void 0) continue;
    if (!Array.isArray(list)) invalid(where, key, "must be a list");
    list.forEach((check, index) => {
      const field = `${key}[${index}]`;
      if (!isRecord(check)) invalid(where, field, "must be a mapping");
      if (typeof check.name !== "string" || typeof check.command !== "string" || check.command === "") {
        invalid(where, field, "needs string name and command");
      }
      if (check.args !== void 0) stringArray(check.args, `${field}.args`, where);
    });
  }
  const review = section(out, "review", where);
  if (review) {
    if (review.model !== void 0 && typeof review.model !== "boolean") invalid(where, "review.model", "must be a boolean");
    if (review.tickets !== void 0 && review.tickets !== "auto" && typeof review.tickets !== "boolean") invalid(where, "review.tickets", "must be true, false or auto");
    checkNumber(review, "timeoutMs", where, { min: 1e3, integer: true }, "review");
    for (const key of ["reviewers", "highRiskReviewers"]) {
      const list = review[key];
      if (list === void 0) continue;
      if (!Array.isArray(list)) invalid(where, `review.${key}`, "must be a list of models or { model, name?, focus? } mappings");
      list.forEach((entry, index) => {
        const field = `review.${key}[${index}]`;
        if (typeof entry === "string") {
          if (!entry.trim()) invalid(where, field, "must be a non-empty model string");
          return;
        }
        if (!isRecord(entry) || typeof entry.model !== "string" || !entry.model.trim()) {
          invalid(where, field, "must be a model string or a mapping with a non-empty string model");
        }
        if (entry.name !== void 0 && (typeof entry.name !== "string" || !entry.name.trim())) invalid(where, `${field}.name`, "must be a non-empty string");
        if (entry.focus !== void 0 && (typeof entry.focus !== "string" || !entry.focus.trim())) invalid(where, `${field}.focus`, "must be a non-empty string");
      });
    }
  }
  const advisor = section(out, "advisor", where);
  if (advisor) {
    if (advisor.plan !== void 0 && typeof advisor.plan !== "boolean") invalid(where, "advisor.plan", "must be a boolean");
    if (advisor.model !== void 0) {
      if (typeof advisor.model !== "string") invalid(where, "advisor.model", "must be provider/id or agent:<name>");
      const problem = ticketModelProblem(advisor.model, { agents: void 0 }, { anyAgent: true });
      if (problem) invalid(where, "advisor.model", `is not valid: ${problem}`);
    }
  }
  const local = normalizeLocal(out.local, where);
  if (local) out.local = local;
  const agents = normalizeAgents(out.agents, where);
  if (agents) out.agents = agents;
  if (out.pricing !== void 0) out.pricing = normalizePricing(out.pricing, where);
  return out;
}
function ignoredWarning(ignored) {
  if (ignored.size === 0) return [];
  return [`Ignored settings that are no longer used: ${[...ignored].join(", ")}. See ${CONFIG_DOCS} for the current settings.`];
}
function validateModels(config, where) {
  for (const key of MODEL_KEYS) {
    const problem = ticketModelProblem(config.models[key], config);
    if (problem) invalid(where, `models.${key}`, `is not valid: ${problem}`);
  }
  if (config.advisor.model !== void 0) {
    const problem = ticketModelProblem(config.advisor.model, config);
    if (problem) invalid(where, "advisor.model", `is not valid: ${problem}`);
  }
  for (const key of ["reviewers", "highRiskReviewers"]) {
    const list = config.review[key];
    if (!list) continue;
    list.forEach((entry, index) => {
      const model = normalizeReviewerSpec(entry).model;
      const problem = ticketModelProblem(model, config);
      if (problem) invalid(where, `review.${key}[${index}]`, `is not valid: ${problem}`);
    });
  }
}
function build(norm) {
  const obj = (key) => isRecord(norm[key]) ? norm[key] : {};
  const worktreeRaw = isRecord(norm.worktree) ? norm.worktree : void 0;
  const config = {
    workspaceDir: typeof norm.workspaceDir === "string" ? norm.workspaceDir : DEFAULTS.workspaceDir,
    models: { ...DEFAULT_MODELS, ...obj("models") },
    ...norm.local ? { local: norm.local } : {},
    agents: isRecord(norm.agents) ? norm.agents : {},
    routing: { ...DEFAULTS.routing, ...obj("routing") },
    build: { ...DEFAULTS.build, ...obj("build") },
    ...worktreeRaw ? { worktree: { default: worktreeRaw.default ?? "ask", ...typeof worktreeRaw.dir === "string" ? { dir: worktreeRaw.dir } : {} } } : {},
    branchPrefix: typeof norm.branchPrefix === "string" ? norm.branchPrefix : DEFAULTS.branchPrefix,
    budgets: { ...DEFAULTS.budgets, ...obj("budgets") },
    checks: Array.isArray(norm.checks) ? norm.checks.map((check) => ({ ...check, args: check.args ?? [] })) : DEFAULTS.checks,
    setup: Array.isArray(norm.setup) ? norm.setup.map((check) => ({ ...check, args: check.args ?? [] })) : DEFAULTS.setup,
    review: { ...DEFAULTS.review, ...obj("review") },
    advisor: { ...DEFAULTS.advisor, ...obj("advisor") },
    // Built-in 2026 pricing defaults sit underneath user rows; user rows always win on matching (provider, model, effectiveFrom) or later dates.
    pricing: [...DEFAULT_PRICING, ...Array.isArray(norm.pricing) ? norm.pricing : []]
  };
  return config;
}
function parseConfig(text, where = "config") {
  const ignored = /* @__PURE__ */ new Set();
  const config = build(normalizeRaw((0, import_yaml.parse)(text) ?? {}, where, ignored));
  validateModels(config, where);
  const warnings = [...ignoredWarning(ignored), ...unpricedWarning(config)];
  if (warnings.length > 0) config.warnings = warnings;
  return config;
}
function layerConfigs(userRaw, projectRaw, warnings = []) {
  const merged = { ...userRaw ?? {} };
  const project = projectRaw ?? {};
  const refused = [];
  for (const [key, value] of Object.entries(project)) {
    if (USER_ONLY_SECTIONS.includes(key)) refused.push(key);
    else merged[key] = value;
  }
  if (refused.length > 0) {
    warnings.push(`Ignored project ${refused.join(", ")}: these are read from the user config (~/.claude/shepherd.yaml) only.`);
  }
  return merged;
}
function pickYaml(base) {
  const yaml = `${base}.yaml`;
  const yml = `${base}.yml`;
  if (existsSync(yaml)) return { path: yaml, exists: true, ignored: existsSync(yml) ? yml : void 0 };
  if (existsSync(yml)) return { path: yml, exists: true };
  return { path: yaml, exists: false };
}
function configPaths(cwd) {
  const project = path.join(cwd, ".shepherd", "config");
  const user = path.join(homedir(), ".claude", "shepherd");
  return {
    projectPath: pickYaml(project).path,
    userPath: pickYaml(user).path,
    watch: [project, user].flatMap((base) => [`${base}.yaml`, `${base}.yml`])
  };
}
function displayPath(file) {
  const home = homedir();
  return file.startsWith(home + path.sep) ? `~${file.slice(home.length)}` : file;
}
var ConfigFileError = class extends WorkflowError {
  constructor(code, file, reason) {
    super(code, reason);
    this.file = file;
    this.reason = reason;
    this.name = "ConfigFileError";
  }
};
function readConfigFile(file, ignored) {
  try {
    return readConfigText(readFileSync(file, "utf8"), file, ignored);
  } catch (error) {
    if (error instanceof ConfigFileError) throw error;
    const code = error instanceof WorkflowError ? error.code : "CONFIG_INVALID";
    throw new ConfigFileError(code, file, redact(error instanceof Error && error.message ? error.message : String(error)));
  }
}
function readConfigText(text, file, ignored) {
  let parsed;
  try {
    parsed = (0, import_yaml.parse)(text);
  } catch (error) {
    const first = (error instanceof Error ? error.message : String(error)).split("\n")[0] ?? "unreadable";
    throw new WorkflowError("CONFIG_INVALID", `${displayPath(file)}: YAML could not be read (${first})`);
  }
  return normalizeRaw(parsed ?? {}, file, ignored);
}
function loadConfig(cwd, fallbackProjectRoot) {
  const { projectPath: ownProjectPath, userPath } = configPaths(cwd);
  const useFallback = !existsSync(ownProjectPath) && !!fallbackProjectRoot && path.resolve(fallbackProjectRoot) !== path.resolve(cwd);
  const projectBase = useFallback ? path.join(fallbackProjectRoot, ".shepherd", "config") : path.join(cwd, ".shepherd", "config");
  const projectPath = useFallback ? pickYaml(projectBase).path : ownProjectPath;
  const warnings = [];
  for (const base of [projectBase, path.join(homedir(), ".claude", "shepherd")]) {
    const { path: used, ignored: ignored2 } = pickYaml(base);
    if (ignored2) warnings.push(`${displayPath(ignored2)} is ignored because ${displayPath(used)} exists; delete one of them.`);
  }
  const ignored = /* @__PURE__ */ new Set();
  const userRaw = existsSync(userPath) ? readConfigFile(userPath, ignored) : void 0;
  const projectRaw = existsSync(projectPath) ? readConfigFile(projectPath, ignored) : void 0;
  if (!userRaw && !projectRaw) return build({});
  const config = build(layerConfigs(userRaw, projectRaw, warnings));
  const where = projectRaw && isRecord(projectRaw.models) ? projectPath : userPath;
  try {
    validateModels(config, displayPath(where));
  } catch (error) {
    throw new ConfigFileError(error instanceof WorkflowError ? error.code : "CONFIG_INVALID", where, redact(error instanceof Error ? error.message : String(error)));
  }
  warnings.push(...ignoredWarning(ignored), ...unpricedWarning(config));
  if (warnings.length > 0) config.warnings = warnings;
  return config;
}
var BUILTIN_PRICE_ROWS = new WeakSet(DEFAULT_PRICING);
function isBuiltinPriceRow(row) {
  return BUILTIN_PRICE_ROWS.has(row);
}
var priceIndexes = /* @__PURE__ */ new WeakMap();
function priceKey(provider, model) {
  return `${provider}\0${model}`;
}
function priceIndex(pricing) {
  const cached = priceIndexes.get(pricing);
  if (cached && cached.length === pricing.length) return cached;
  const byKey = /* @__PURE__ */ new Map();
  pricing.forEach((row) => {
    const day = normalizeEffectiveFrom(row.effectiveFrom);
    if (!day) return;
    const key = priceKey(row.provider, row.model);
    let bucket = byKey.get(key);
    if (!bucket) {
      bucket = { user: [], builtin: [] };
      byKey.set(key, bucket);
    }
    (BUILTIN_PRICE_ROWS.has(row) ? bucket.builtin : bucket.user).push({ day, row });
  });
  const byDay = (a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0;
  for (const bucket of byKey.values()) {
    bucket.user.sort(byDay);
    bucket.builtin.sort(byDay);
  }
  const index = { length: pricing.length, byKey };
  priceIndexes.set(pricing, index);
  return index;
}
function newestOnOrBefore(list, day) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = lo + hi >>> 1;
    if (list[mid].day <= day) lo = mid + 1;
    else hi = mid;
  }
  return lo === 0 ? void 0 : list[lo - 1].row;
}
function priceFor(pricing, provider, model, at) {
  if (Number.isNaN(at.getTime())) return void 0;
  const index = priceIndex(pricing);
  const canonical = canonicalModelId(provider, model);
  const exactBucket = index.byKey.get(priceKey(provider, model));
  const canonBucket = canonical !== model ? index.byKey.get(priceKey(provider, canonical)) : void 0;
  if (!exactBucket && !canonBucket) {
    return provider === "local" ? { provider, model, effectiveFrom: "1970-01-01", inputPerMillionUsd: 0, outputPerMillionUsd: 0 } : void 0;
  }
  const day = at.toISOString().slice(0, 10);
  return (exactBucket ? newestOnOrBefore(exactBucket.user, day) : void 0) ?? (canonBucket ? newestOnOrBefore(canonBucket.user, day) : void 0) ?? (exactBucket ? newestOnOrBefore(exactBucket.builtin, day) : void 0) ?? (canonBucket ? newestOnOrBefore(canonBucket.builtin, day) : void 0);
}
function unpricedConfigModels(config, at = /* @__PURE__ */ new Date()) {
  const out = /* @__PURE__ */ new Set();
  for (const value of [...MODEL_KEYS.map((key) => config.models[key]), ...config.advisor.model ? [config.advisor.model] : []]) {
    const model = parseTicketModel(value, config);
    if (model.kind === "pi") {
      if (model.provider === "local") continue;
      if (!priceFor(config.pricing, model.provider, model.id, at)) out.add(`${model.provider}/${model.id}`);
      continue;
    }
    if (!model.model) continue;
    if (model.name === "cursor-agent") {
      const lower = model.model.toLowerCase();
      if (lower === "auto" || lower.startsWith("auto-smart")) continue;
      const inferred = inferProviderForModel(model.model);
      if (inferred.provider !== "cursor" && !priceFor(config.pricing, inferred.provider, inferred.model, at)) {
        out.add(`${inferred.provider}/${inferred.model}`);
      }
      continue;
    }
    const provider = AGENT_DEFAULT_PROVIDER[model.name];
    if (provider && !priceFor(config.pricing, provider, model.model, at)) out.add(`${provider}/${model.model}`);
  }
  return [...out];
}
function unpricedWarning(config) {
  const unpriced = unpricedConfigModels(config);
  return unpriced.length > 0 ? [`No pricing rows for ${unpriced.join(", ")}: their cost is unknown. Add rows under pricing in ~/.claude/shepherd.yaml (see ${CONFIG_DOCS}).`] : [];
}

// src/shepherd-home.ts
import { existsSync as existsSync3, readdirSync as readdirSync2, readFileSync as readFileSync3, rmSync as rmSync2, statSync as statSync2 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import path3 from "node:path";

// src/cost/ledger.ts
function unpricedModels(records, pricing) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const record of records) {
    if (!record.model || record.meter === "not-metered") continue;
    const key = `${record.provider}/${record.model}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!priceFor(pricing, record.provider, record.model, new Date(record.at))) out.push(key);
  }
  return out;
}
var MICRO = 1e6;
function toMicro(usd) {
  return Math.round(usd * MICRO);
}
function fromMicro(micro) {
  return Math.round(micro) / MICRO;
}
function estimateUnknownMicro(record, pricing) {
  const listed = typeof record.listPriceUsd === "number" && record.listPriceUsd > 0 ? toMicro(record.listPriceUsd) : null;
  const knownTokens = (record.inputTokens ?? 0) + (record.outputTokens ?? 0) + (record.cacheReadTokens ?? 0) + (record.cacheWriteTokens ?? 0);
  const anyNull = record.inputTokens === null || record.outputTokens === null || record.cacheReadTokens === null || record.cacheWriteTokens === null;
  if (knownTokens === 0 && anyNull) return listed;
  const rows = pricing.filter(
    (row) => row.provider === record.provider && // A tier row prices only calls ledgered under its own id, so it is not every unknown model's worst case.
    !(isTierModelId(row.model) && row.model !== record.model) && !(isBuiltinPriceRow(row) && row.inputPerMillionUsd === 0 && row.outputPerMillionUsd === 0 && (row.cacheReadPerMillionUsd ?? 0) === 0 && (row.cacheWritePerMillionUsd ?? 0) === 0)
  );
  if (rows.length === 0) return listed;
  let worst = 0;
  const write1h = Math.min(record.cacheWrite1hTokens ?? 0, record.cacheWriteTokens ?? 0);
  for (const row of rows) {
    const writeRate = row.cacheWritePerMillionUsd ?? row.inputPerMillionUsd;
    const usd = ((record.inputTokens ?? 0) * row.inputPerMillionUsd + (record.outputTokens ?? 0) * row.outputPerMillionUsd + // As in estimateUsd: a row without cache rates bills cache tokens at the input rate, never free.
    (record.cacheReadTokens ?? 0) * (row.cacheReadPerMillionUsd ?? row.inputPerMillionUsd) + ((record.cacheWriteTokens ?? 0) - write1h) * writeRate + write1h * (row.cacheWrite1hPerMillionUsd ?? writeRate)) / MICRO;
    worst = Math.max(worst, toMicro(usd));
  }
  return Math.max(worst, listed ?? 0);
}
function bump(bucket, key, known, unknown, estimated, apiEquiv, rec) {
  const current = bucket[key] ?? { known: 0, unknown: 0, estimated: 0, apiEquiv: 0, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } };
  current.known += known;
  current.unknown += unknown;
  current.estimated += estimated;
  current.apiEquiv += apiEquiv;
  current.tokens.input += rec.inputTokens ?? 0;
  current.tokens.output += rec.outputTokens ?? 0;
  current.tokens.cacheRead += rec.cacheReadTokens ?? 0;
  current.tokens.cacheWrite += rec.cacheWriteTokens ?? 0;
  bucket[key] = current;
}
function finish(bucket) {
  const out = {};
  for (const [key, value] of Object.entries(bucket)) {
    out[key] = {
      knownUsd: fromMicro(value.known),
      unknown: value.unknown,
      estimatedUnknownUsd: fromMicro(value.estimated),
      apiEquivalentUsd: fromMicro(value.apiEquiv),
      tokens: { ...value.tokens }
    };
  }
  return out;
}
function summarize(records, options = {}) {
  const pricing = options.pricing ?? [];
  const flat = toMicro(options.unknownCallUsd ?? DEFAULT_UNKNOWN_CALL_USD);
  let known = 0;
  let apiEquiv = 0;
  let unknown = 0;
  let estimated = 0;
  let unestimated = 0;
  let notMetered = 0;
  const tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const phase = {};
  const provider = {};
  const model = {};
  const task = {};
  for (const record of records) {
    let k = 0;
    let u = 0;
    let e = 0;
    let eq = 0;
    if (record.meter === "not-metered") notMetered += 1;
    if (record.actualUsd === null) {
      u = 1;
      unknown += 1;
      const guess = estimateUnknownMicro(record, pricing);
      if (guess === null) {
        unestimated += 1;
        e = flat;
      } else e = guess;
      estimated += e;
      eq = e;
    } else {
      k = toMicro(record.actualUsd);
      known += k;
      eq = typeof record.listPriceUsd === "number" && Number.isFinite(record.listPriceUsd) && record.listPriceUsd > 0 ? Math.max(k, toMicro(record.listPriceUsd)) : k;
    }
    apiEquiv += eq;
    tokens.input += record.inputTokens ?? 0;
    tokens.output += record.outputTokens ?? 0;
    tokens.cacheRead += record.cacheReadTokens ?? 0;
    tokens.cacheWrite += record.cacheWriteTokens ?? 0;
    bump(phase, record.phase, k, u, e, eq, record);
    bump(provider, record.provider, k, u, e, eq, record);
    bump(model, record.model, k, u, e, eq, record);
    bump(task, record.taskId, k, u, e, eq, record);
  }
  return {
    knownUsd: fromMicro(known),
    apiEquivalentUsd: fromMicro(apiEquiv),
    tokens,
    unknownRecords: unknown,
    unknownCount: unknown,
    notMeteredRecords: notMetered,
    estimatedUnknownUsd: fromMicro(estimated),
    unestimatedUnknownCount: unestimated,
    byPhase: finish(phase),
    byProvider: finish(provider),
    byModel: finish(model),
    byTask: finish(task)
  };
}
function budgetStatus(knownUsd, limit, ratio, unknown = {}) {
  const spent = toMicro(knownUsd) + toMicro(unknown.estimatedUnknownUsd ?? 0);
  const cap = toMicro(limit);
  if (spent >= cap) return "hard";
  return spent >= Math.round(cap * ratio) ? "soft" : "ok";
}
function budgetStatusFor(summary, limit, ratio) {
  return budgetStatus(summary.knownUsd, limit, ratio, summary);
}
function makeDayKey(timeZone) {
  if (!timeZone) return (at) => (typeof at === "string" ? at : at.toISOString()).slice(0, 10);
  const format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  return (at) => format.format(typeof at === "string" ? new Date(at) : at);
}
function recordsForDay(records, now, dayKey = makeDayKey()) {
  const today = dayKey(now);
  return records.filter((record) => dayKey(record.at) === today);
}

// src/storage/store.ts
import { appendFileSync, closeSync, existsSync as existsSync2, fsyncSync, linkSync, mkdirSync, openSync, readFileSync as readFileSync2, readdirSync, renameSync, rmSync, statSync, unlinkSync, readSync, writeFileSync, writeSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path2 from "node:path";
var DEFAULT_LOCK_TIMEOUT_MS = 1e4;
var chains = /* @__PURE__ */ new Map();
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function pidAlive(pid) {
  if (pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
function readLockRaw(lockPath) {
  try {
    return readFileSync2(lockPath, "utf8");
  } catch {
    return void 0;
  }
}
function breakStaleLock(lockPath, staleMs) {
  const raw = readLockRaw(lockPath);
  if (raw === void 0) return;
  let stale = false;
  try {
    const current = JSON.parse(raw);
    if (typeof current.pid === "number" && typeof current.at === "number") {
      stale = !pidAlive(current.pid) && Date.now() - current.at > staleMs;
    } else {
      stale = Date.now() - statSync(lockPath).mtimeMs > staleMs;
    }
  } catch {
    try {
      stale = Date.now() - statSync(lockPath).mtimeMs > staleMs;
    } catch {
      return;
    }
  }
  if (!stale) return;
  const tomb = `${lockPath}.stale.${randomUUID()}`;
  try {
    renameSync(lockPath, tomb);
  } catch {
    return;
  }
  if (readLockRaw(tomb) === raw) {
    rmSync(tomb, { force: true });
    return;
  }
  try {
    linkSync(tomb, lockPath);
  } catch {
  }
  rmSync(tomb, { force: true });
}
async function acquireFile(lockPath, options = {}) {
  mkdirSync(path2.dirname(lockPath), { recursive: true });
  const token = `${process.pid}-${Date.now()}-${randomUUID()}`;
  const payload = JSON.stringify({ pid: process.pid, token, at: Date.now() });
  const deadline = Date.now() + (options.timeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS);
  let delay = 5;
  for (; ; ) {
    try {
      const fd = openSync(lockPath, "wx");
      try {
        writeFileSync(fd, payload);
      } finally {
        closeSync(fd);
      }
      return () => {
        try {
          const current = JSON.parse(readFileSync2(lockPath, "utf8"));
          if (current.token === token) unlinkSync(lockPath);
        } catch {
        }
      };
    } catch (error) {
      const code = error.code;
      if (code !== "EEXIST") throw error;
      breakStaleLock(lockPath, options.staleMs ?? 1e3);
      if (Date.now() >= deadline) break;
      await sleep(Math.min(delay, Math.max(1, deadline - Date.now())));
      delay = Math.min(delay * 2, 100);
    }
  }
  throw new WorkflowError("LOCKED", `Could not acquire lock ${lockPath}`);
}
async function withLock(lockPath, fn, options) {
  const previous = chains.get(lockPath) ?? Promise.resolve();
  let releaseChain = () => {
  };
  const current = new Promise((resolve) => {
    releaseChain = resolve;
  });
  const tail = previous.then(() => current);
  chains.set(lockPath, tail);
  try {
    await previous.catch(() => void 0);
    const releaseFile = await acquireFile(lockPath, options);
    try {
      return await fn();
    } finally {
      releaseFile();
    }
  } finally {
    releaseChain();
    if (chains.get(lockPath) === tail) chains.delete(lockPath);
  }
}
function atomicWrite(file, data) {
  mkdirSync(path2.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    const fd = openSync(tmp, "w");
    try {
      writeSync(fd, data);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, file);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}
function writeOnce(file, data) {
  mkdirSync(path2.dirname(file), { recursive: true });
  const fd = openSync(file, "wx");
  try {
    writeFileSync(fd, data);
  } finally {
    closeSync(fd);
  }
}
function repairTail(file) {
  let size;
  try {
    size = statSync(file).size;
  } catch {
    return;
  }
  if (size === 0) return;
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(1);
    readSync(fd, buf, 0, 1, size - 1);
    if (buf[0] !== 10) appendFileSync(file, "\n");
  } finally {
    closeSync(fd);
  }
}
function readEvents(file) {
  if (!existsSync2(file)) return { events: [], corrupt: 0, tornTail: false };
  const lines = readFileSync2(file, "utf8").split("\n");
  let last = lines.length - 1;
  while (last >= 0 && !lines[last].trim()) last--;
  const events = [];
  let corrupt = 0;
  let tornTail = false;
  for (let i = 0; i <= last; i++) {
    if (!lines[i].trim()) continue;
    try {
      events.push(JSON.parse(lines[i]));
    } catch {
      if (i === last) tornTail = true;
      else corrupt++;
    }
  }
  return { events, corrupt, tornTail };
}
function foldEvents(events) {
  let state;
  for (const event of events) {
    if (event.state) {
      state = event.state;
    } else if (state && (event.patch || event.removed)) {
      const next = { ...state, ...event.patch ?? {} };
      for (const key of event.removed ?? []) delete next[key];
      state = next;
    }
  }
  return state;
}
function diffState(before, after) {
  const a = before;
  const b = after;
  const patch = {};
  const removed = [];
  for (const key of Object.keys(b)) {
    if (b[key] === void 0) continue;
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) patch[key] = b[key];
  }
  for (const key of Object.keys(a)) {
    if (a[key] !== void 0 && b[key] === void 0) removed.push(key);
  }
  return { patch, removed, changed: [...Object.keys(patch), ...removed] };
}
function fileSig(file) {
  try {
    const st = statSync(file);
    return { mtimeMs: st.mtimeMs, size: st.size, ino: st.ino };
  } catch {
    return void 0;
  }
}
function sameSig(a, b) {
  return !!a && !!b && a.mtimeMs === b.mtimeMs && a.size === b.size && a.ino === b.ino;
}
function readClaim(file) {
  try {
    const parsed = JSON.parse(readFileSync2(file, "utf8"));
    return typeof parsed.pid === "number" ? { pid: parsed.pid, checkout: typeof parsed.checkout === "string" ? parsed.checkout : "" } : void 0;
  } catch {
    return void 0;
  }
}
function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
var TaskStore = class {
  constructor(root, activeOverride) {
    this.root = root;
    this.activeOverride = activeOverride;
  }
  ledgerCache;
  seqCache = /* @__PURE__ */ new Map();
  activePath() {
    return this.activeOverride ?? path2.join(this.root, "active-task.json");
  }
  taskDir(taskId) {
    return path2.join(this.root, "tasks", taskId);
  }
  lockPath(taskId) {
    return path2.join(this.taskDir(taskId), ".lock");
  }
  listTaskIds() {
    const dir2 = path2.join(this.root, "tasks");
    if (!existsSync2(dir2)) return [];
    return readdirSync(dir2).filter((name) => existsSync2(path2.join(dir2, name, "events.jsonl")));
  }
  /** The pointer file: the active task and the branch that was checked out when it was last resolved (absent in older files). */
  readActiveFile() {
    const file = this.activePath();
    if (!existsSync2(file)) return {};
    try {
      const parsed = JSON.parse(readFileSync2(file, "utf8"));
      return {
        ...typeof parsed.taskId === "string" ? { taskId: parsed.taskId } : {},
        ...typeof parsed.seenBranch === "string" ? { seenBranch: parsed.seenBranch } : {}
      };
    } catch {
      return {};
    }
  }
  readActive() {
    return this.readActiveFile().taskId;
  }
  /** Points at a task. `seenBranch` is the branch checked out now; left out, the recorded one is kept. */
  setActive(taskId, seenBranch) {
    const seen = seenBranch ?? this.readActiveFile().seenBranch;
    atomicWrite(this.activePath(), JSON.stringify({ taskId, ...seen ? { seenBranch: seen } : {} }, null, 2));
  }
  /**
   * Claims the task's build for this process atomically: refused (returns who holds it) while another live process holds
   * it, so two builds never run on one task at once. A claim whose process is gone is taken over via atomic tombstone.
   */
  claimBuild(taskId, checkout, at) {
    const file = path2.join(this.taskDir(taskId), "build.claim");
    mkdirSync(path2.dirname(file), { recursive: true });
    const payload = JSON.stringify({ pid: process.pid, checkout, at }, null, 2);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const tmp = `${file}.tmp.${randomUUID()}`;
      try {
        writeFileSync(tmp, payload, { flag: "wx" });
        try {
          linkSync(tmp, file);
          return void 0;
        } catch (linkErr) {
          const code = linkErr.code;
          if (code === "EPERM" || code === "ENOTSUP" || code === "EXDEV") {
            const fd = openSync(file, "wx");
            try {
              writeFileSync(fd, payload);
            } finally {
              closeSync(fd);
            }
            return void 0;
          }
          throw linkErr;
        }
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        const held2 = readClaim(file);
        if (held2 && held2.pid === process.pid) {
          atomicWrite(file, payload);
          return void 0;
        }
        if (held2 && processAlive(held2.pid)) return held2;
        const tomb = `${file}.stale.${randomUUID()}`;
        try {
          renameSync(file, tomb);
          const moved = readClaim(tomb);
          if (moved && moved.pid !== process.pid && processAlive(moved.pid)) {
            try {
              linkSync(tomb, file);
            } catch {
            }
            rmSync(tomb, { force: true });
            return moved;
          }
          rmSync(tomb, { force: true });
        } catch {
        }
      } finally {
        rmSync(tmp, { force: true });
      }
    }
    const held = readClaim(file);
    if (held && held.pid === process.pid) return void 0;
    return held ?? { pid: -1, checkout: "" };
  }
  /** Drops this process's build claim on the task; another process's claim stays. */
  releaseBuild(taskId) {
    const file = path2.join(this.taskDir(taskId), "build.claim");
    if (readClaim(file)?.pid === process.pid) rmSync(file, { force: true });
  }
  /** Who holds the task's build while that process is alive (this one included); undefined when no build runs. */
  liveBuildClaim(taskId) {
    const held = readClaim(path2.join(this.taskDir(taskId), "build.claim"));
    return held && processAlive(held.pid) ? held : void 0;
  }
  /**
   * The persistent "build in progress" marker (`build.active`): set when a build starts and kept between `shepherd build
   * --once` runs, which hold no claim while a ticket is not running. Cleared when the build is done or stopped, and when
   * the task closes. The pretool guard honours it as well as a live claim.
   */
  markBuilding(taskId, at) {
    atomicWrite(path2.join(this.taskDir(taskId), "build.active"), JSON.stringify({ at }, null, 2));
  }
  /** Clears the build-in-progress marker. */
  clearBuilding(taskId) {
    rmSync(path2.join(this.taskDir(taskId), "build.active"), { force: true });
  }
  /** Whether the task's build-in-progress marker is set. */
  buildInProgress(taskId) {
    return existsSync2(path2.join(this.taskDir(taskId), "build.active"));
  }
  watermarkPath() {
    return path2.join(this.root, "agent-logs.json");
  }
  /** Held while the watermark is read, changed and written back: hooks of several sessions can run at once. */
  withWatermarkLock(fn) {
    return withLock(path2.join(this.root, "agent-logs.lock"), fn);
  }
  /** The repo's agent-log watermark (`agent-logs.json`), or undefined before the first sweep or when unreadable. */
  readAgentWatermark() {
    try {
      const parsed = JSON.parse(readFileSync2(this.watermarkPath(), "utf8"));
      if (typeof parsed.since !== "string" || !parsed.files || typeof parsed.files !== "object") return void 0;
      const files = {};
      for (const [file, entry] of Object.entries(parsed.files)) if (typeof entry?.offset === "number" && entry.offset >= 0) files[file] = { offset: entry.offset, ...typeof entry.owner === "string" && entry.owner ? { owner: entry.owner } : {} };
      return { since: parsed.since, files };
    } catch {
      return void 0;
    }
  }
  /** Writes the watermark. A caller that read it first holds `withWatermarkLock` around both. */
  writeAgentWatermark(mark) {
    atomicWrite(this.watermarkPath(), JSON.stringify(mark, null, 2));
  }
  /** Moves a file's offset forward (a ticket meter has consumed it), under the lock. Does nothing before the watermark exists. */
  advanceAgentLog(file, offset, owner) {
    return this.withWatermarkLock(() => {
      const mark = this.readAgentWatermark();
      if (!mark || (mark.files[file]?.offset ?? -1) >= offset) return;
      mark.files[file] = { offset, ...owner ? { owner } : mark.files[file]?.owner ? { owner: mark.files[file].owner } : {} };
      this.writeAgentWatermark(mark);
    });
  }
  /** No active task (the file stays, with no id). */
  clearActive() {
    const seen = this.readActiveFile().seenBranch;
    atomicWrite(this.activePath(), JSON.stringify(seen ? { seenBranch: seen } : {}, null, 2));
  }
  /** Number of corrupt (non-tail) lines in a task's event log. */
  corruptEventLines(taskId) {
    return readEvents(path2.join(this.taskDir(taskId), "events.jsonl")).corrupt;
  }
  /** state.json is the source of truth; the event log is replayed only if it is missing or corrupt. */
  load(taskId) {
    const dir2 = this.taskDir(taskId);
    const snapshotPath = path2.join(dir2, "state.json");
    if (existsSync2(snapshotPath)) {
      try {
        const parsed = JSON.parse(readFileSync2(snapshotPath, "utf8"));
        if (parsed && typeof parsed === "object" && typeof parsed.taskId === "string") return parsed;
      } catch {
      }
    }
    const folded = foldEvents(readEvents(path2.join(dir2, "events.jsonl")).events);
    if (!folded) return void 0;
    atomicWrite(snapshotPath, JSON.stringify(folded, null, 2));
    return folded;
  }
  nextSeq(eventsPath) {
    const size = existsSync2(eventsPath) ? statSync(eventsPath).size : 0;
    const cached = this.seqCache.get(eventsPath);
    if (cached && cached.size === size) return cached.seq + 1;
    const { events } = readEvents(eventsPath);
    return events.reduce((max, event) => typeof event.seq === "number" && event.seq > max ? event.seq : max, 0) + 1;
  }
  appendEvent(eventsPath, event) {
    repairTail(eventsPath);
    appendFileSync(eventsPath, `${JSON.stringify(event)}
`);
    this.seqCache.set(eventsPath, { size: statSync(eventsPath).size, seq: event.seq });
  }
  async update(taskId, reason, mutate) {
    return withLock(this.lockPath(taskId), async () => {
      const dir2 = this.taskDir(taskId);
      const eventsPath = path2.join(dir2, "events.jsonl");
      const current = this.load(taskId);
      if (!current) throw new WorkflowError("NO_TASK", `Task ${taskId} does not exist`);
      const next = redactUnknown(mutate(structuredClone(current)));
      next.updatedAt = next.updatedAt || current.updatedAt;
      const cleanReason = redactUnknown(reason);
      const diff = diffState(current, next);
      const event = {
        seq: this.nextSeq(eventsPath),
        at: next.updatedAt,
        type: "transition",
        from: current.phase,
        to: next.phase,
        reason: typeof cleanReason === "string" ? cleanReason : reason,
        changed: diff.changed,
        patch: diff.patch,
        ...diff.removed.length ? { removed: diff.removed } : {}
      };
      mkdirSync(dir2, { recursive: true });
      this.appendEvent(eventsPath, event);
      atomicWrite(path2.join(dir2, "state.json"), JSON.stringify(next, null, 2));
      return next;
    });
  }
  async create(state) {
    const clean = redactUnknown(state);
    return withLock(this.lockPath(clean.taskId), async () => {
      const dir2 = this.taskDir(clean.taskId);
      mkdirSync(dir2, { recursive: true });
      const eventsPath = path2.join(dir2, "events.jsonl");
      if (existsSync2(eventsPath)) {
        throw new WorkflowError("TASK_EXISTS", `Task ${clean.taskId} already exists`);
      }
      const event = {
        seq: 1,
        at: clean.updatedAt,
        type: "transition",
        from: "IDLE",
        to: clean.phase,
        reason: "create",
        state: clean
      };
      writeFileSync(eventsPath, `${JSON.stringify(event)}
`, { flag: "wx" });
      this.seqCache.set(eventsPath, { size: statSync(eventsPath).size, seq: 1 });
      atomicWrite(path2.join(dir2, "state.json"), JSON.stringify(clean, null, 2));
      this.setActive(clean.taskId);
      return clean;
    });
  }
  writeText(taskId, relative, data) {
    const file = path2.join(this.taskDir(taskId), relative);
    atomicWrite(file, data);
    return file;
  }
  /** Writes `files` (name to content) under a task subfolder and removes any other file left there by an earlier draft. */
  replaceTextDir(taskId, relative, files) {
    const dir2 = path2.join(this.taskDir(taskId), relative);
    mkdirSync(dir2, { recursive: true });
    for (const [name, data] of Object.entries(files)) atomicWrite(path2.join(dir2, name), data);
    for (const name of readdirSync(dir2)) if (!(name in files)) rmSync(path2.join(dir2, name), { recursive: true, force: true });
    return Object.keys(files).map((name) => path2.join(dir2, name));
  }
  writeOnceText(taskId, relative, data) {
    const file = path2.join(this.taskDir(taskId), relative);
    if (existsSync2(file)) {
      throw new WorkflowError("IMMUTABLE", `${relative} is already frozen and cannot be overwritten.`);
    }
    writeOnce(file, data);
    return file;
  }
  readText(taskId, relative) {
    const file = path2.join(this.taskDir(taskId), relative);
    if (!existsSync2(file)) return void 0;
    return readFileSync2(file, "utf8");
  }
  /** Held around concurrent ledger read-modify-append sequences (such as Pi session sweeps). */
  withLedgerLock(fn) {
    return withLock(path2.join(this.root, "cost", "ledger.lock"), fn);
  }
  appendLedger(record) {
    this.appendLedgerBatch([record]);
  }
  appendLedgerBatch(records) {
    if (records.length === 0) return;
    const file = path2.join(this.root, "cost", "ledger.jsonl");
    mkdirSync(path2.dirname(file), { recursive: true });
    const lines = records.map((record) => `${JSON.stringify(redactUnknown(record))}
`).join("");
    repairTail(file);
    appendFileSync(file, lines);
  }
  /** Appends one line to `metrics/tickets.jsonl`, the per-ticket log of /build. Append-only: never rewritten or truncated. */
  appendTicketLog(entry) {
    const file = path2.join(this.root, "metrics", "tickets.jsonl");
    mkdirSync(path2.dirname(file), { recursive: true });
    repairTail(file);
    appendFileSync(file, `${JSON.stringify(redactUnknown(entry))}
`);
  }
  readLedger() {
    const file = path2.join(this.root, "cost", "ledger.jsonl");
    const sig = fileSig(file);
    if (!sig) {
      this.ledgerCache = void 0;
      return [];
    }
    if (this.ledgerCache && sameSig(this.ledgerCache.sig, sig)) return this.ledgerCache.records.slice();
    const records = [];
    for (const line of readFileSync2(file, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        records.push(JSON.parse(line));
      } catch {
      }
    }
    this.ledgerCache = { sig, records };
    return records.slice();
  }
  /** Appends a `route` event to the task log without touching state.json. */
  async appendRoute(taskId, route, at) {
    await withLock(this.lockPath(taskId), async () => {
      const dir2 = this.taskDir(taskId);
      if (!existsSync2(dir2)) return;
      const eventsPath = path2.join(dir2, "events.jsonl");
      const clean = redactUnknown(route);
      this.appendEvent(eventsPath, { seq: this.nextSeq(eventsPath), at, type: "route", route: clean });
    });
  }
  notify(message) {
    const file = path2.join(this.root, "notifications.jsonl");
    mkdirSync(this.root, { recursive: true });
    writeFileSync(file, `${JSON.stringify({ at: (/* @__PURE__ */ new Date()).toISOString(), message: redactUnknown(message) })}
`, { flag: "a" });
  }
};

// src/shepherd-home.ts
var repoStoreCache = /* @__PURE__ */ new Map();
function cachedStore(dir2) {
  let store = repoStoreCache.get(dir2);
  if (!store) {
    store = new TaskStore(dir2);
    repoStoreCache.set(dir2, store);
  }
  return store;
}
function shepherdHome(env = process.env, home = homedir2()) {
  return env.SHEPHERD_HOME || path3.join(home, ".claude", "shepherd");
}
var reposFile = (shepherd) => path3.join(shepherd, "repos.json");
function registeredRepos(shepherd) {
  try {
    const parsed = JSON.parse(readFileSync3(reposFile(shepherd), "utf8"));
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string" && path3.isAbsolute(item)) : [];
  } catch {
    return [];
  }
}
function dailyRecordsOf(dirs, now, timeZone) {
  const out = [];
  const dayKey = makeDayKey(timeZone);
  for (const dir2 of new Set(dirs.map((item) => path3.resolve(item)))) {
    try {
      if (existsSync3(dir2)) out.push(...recordsForDay(cachedStore(dir2).readLedger(), now, dayKey));
    } catch {
    }
  }
  return out;
}
function readJson(file) {
  try {
    return JSON.parse(readFileSync3(file, "utf8"));
  } catch {
    return void 0;
  }
}

// src/agent-models.ts
var execFileAsync = promisify(execFile);
var AGENT_MODELS_CACHE_FILE = "agent-models.json";
var LIVE_CACHE_MS = 60 * 6e4;
var ERROR_CACHE_MS = 6e4;
var DISCOVER_TIMEOUT_MS = 4e3;
var DISCOVER_MAX_BUFFER = 16 * 1024 * 1024;
var CURSOR_SMART_SETTINGS = ["cost", "balanced", "intelligence"];
var CURATED = {
  claude: [
    { id: "claude-opus-5-6", label: "Claude Opus 5.6" },
    { id: "claude-sonnet-5-6", label: "Claude Sonnet 5.6" },
    { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
    { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
    { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
    { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
    { id: "opus", label: "Claude Opus (alias)", note: "highest reasoning" },
    { id: "sonnet", label: "Claude Sonnet (alias)", note: "balanced default" },
    { id: "haiku", label: "Claude Haiku (alias)", note: "fast & low cost" },
    { id: "fable", label: "Claude Fable (alias)", note: "deep advisor" },
    { id: "opusplan", label: "Claude OpusPlan (alias)", note: "opus plan, sonnet build" },
    { id: "best", label: "Claude Best (alias)" }
  ],
  codex: [
    { id: "gpt-6.3-astra", label: "GPT-6.3-Astra", note: "most capable" },
    { id: "gpt-6.2-sol", label: "GPT-6.2-Sol" },
    { id: "gpt-6.2-astra", label: "GPT-6.2-Astra" },
    { id: "gpt-6.1-terra", label: "GPT-6.1 Terra" },
    { id: "gpt-6.1-sol", label: "GPT-6.1-Sol" },
    { id: "gpt-6-astra", label: "GPT-6-Astra" },
    { id: "gpt-6-sol", label: "GPT-6-Sol" },
    { id: "gpt-6-luna", label: "GPT-6-Luna" },
    { id: "gpt-5.6-luna", label: "GPT-5.6-Luna" }
  ],
  agy: [
    { id: "gemini-4-neon-high", label: "Gemini 4 Neon (High)", note: "flagship coding & reasoning" },
    { id: "gemini-4-neon-medium", label: "Gemini 4 Neon (Medium)", note: "balanced Neon" },
    { id: "gemini-helium-high", label: "Gemini Helium (High)", note: "fast & economical" },
    { id: "gemini-helium-medium", label: "Gemini Helium (Medium)" },
    { id: "gemini-4-hydrogen-high", label: "Gemini 4 Hydrogen (High)", note: "fast & economical" },
    { id: "gemini-4-carbon-high", label: "Gemini 4 Carbon (High)", note: "high-throughput coding" },
    { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" }
  ],
  gemini: [
    { id: "gemini-4-neon", label: "Gemini 4 Neon", note: "flagship coding & reasoning" },
    { id: "gemini-4-argon", label: "Gemini 4 Argon", note: "flagship review" },
    { id: "gemini-helium", label: "Gemini Helium", note: "fast & economical" },
    { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "fast & economical" },
    { id: "gemini-4-carbon", label: "Gemini 4 Carbon", note: "balanced coding" },
    { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", note: "fast & low cost" }
  ],
  grok: [
    { id: "grok-4.7", label: "Grok 4.7", note: "flagship xAI" },
    { id: "grok-4.6", label: "Grok 4.6" },
    { id: "grok-4.3", label: "Grok 4.3" },
    { id: "grok-code-fast", label: "Grok Code Fast", note: "fast low-cost coding" },
    { id: "grok-build-0.1", label: "Grok Build 0.1" }
  ],
  "cursor-agent": [
    { id: "auto", label: "Auto (Cursor router)", note: "included router" }
  ],
  opencode: [
    { id: "anthropic/claude-sonnet-5-6", label: "Claude Sonnet 5.6" },
    { id: "anthropic/claude-opus-5-6", label: "Claude Opus 5.6" },
    { id: "anthropic/claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
    { id: "anthropic/claude-opus-5-5", label: "Claude Opus 5.5" },
    { id: "openai/gpt-6.1-sol", label: "GPT-6.1 Sol" },
    { id: "openai/gpt-6.3-astra", label: "GPT-6.3 Astra" },
    { id: "openai/gpt-6.2-astra", label: "GPT-6.2 Astra" },
    { id: "google/gemini-4-argon", label: "Gemini 4 Argon" }
  ]
};
var LIVE_PROBES = {
  "cursor-agent": { cmd: "cursor-agent", args: ["--list-models"] },
  codex: { cmd: "codex", args: ["debug", "models"] },
  agy: { cmd: "agy", args: ["models"] },
  opencode: { cmd: "opencode", args: ["models"] }
};
var stripAnsi = (text) => text.replace(/\u001b\[[0-9;?]*[A-Za-z]/g, "");
function parseCursorListModels(output) {
  const plain = stripAnsi(output);
  const smart = /(?<![\w-])auto-smart(?![\w-])/.test(plain);
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of plain.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^available models/i.test(line) || /^[-=]+$/.test(line)) continue;
    const match = /^([A-Za-z0-9][A-Za-z0-9._:/[\]=+-]*)\s+(?:-|—|:)\s+(.+)$/.exec(line);
    if (!match) continue;
    const id = match[1].trim();
    const label = match[2].trim();
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({ id, label });
  }
  return { smart, items };
}
function parseCodexModelCatalog(output) {
  const parsed = JSON.parse(output);
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.models)) throw new Error("codex model catalog has no models array");
  const rows = [];
  const seen = /* @__PURE__ */ new Set();
  parsed.models.forEach((m, index) => {
    if (!m || typeof m !== "object" || typeof m.slug !== "string" || !m.slug || seen.has(m.slug)) return;
    if (m.visibility !== void 0 && m.visibility !== "list") return;
    seen.add(m.slug);
    const label = typeof m.display_name === "string" && m.display_name.trim() ? m.display_name.trim() : m.slug;
    const note = typeof m.description === "string" ? m.description.trim().replace(/\s+/g, " ") : "";
    rows.push({
      id: m.slug,
      label,
      ...note ? { note: note.length > 100 ? `${note.slice(0, 99)}\u2026` : note } : {},
      priority: typeof m.priority === "number" ? m.priority : Number.MAX_SAFE_INTEGER,
      index
    });
  });
  rows.sort((a, b) => a.priority - b.priority || a.index - b.index);
  return rows.map(({ id, label, note }) => ({ id, label, ...note ? { note } : {} }));
}
function parseGenericModelList(output) {
  const plain = stripAnsi(output);
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of plain.split(/\n/)) {
    const line = (raw.split("\r").pop() ?? "").trim();
    if (!line || /^(available|models|usage|error|warning|---+)/i.test(line)) continue;
    const sep = /^([A-Za-z0-9][A-Za-z0-9._:/+-]*)(?:\t+| {2,}|\s+(?:-|—)\s+)(.+)$/.exec(line);
    const id = sep ? sep[1] : /^([A-Za-z0-9][A-Za-z0-9._:/+-]*)$/.exec(line)?.[1];
    if (!id || id.length < 2 || seen.has(id)) continue;
    if (!/[-._/:0-9]/.test(id) && !["auto", "opus", "sonnet", "haiku", "fable", "best"].includes(id)) continue;
    seen.add(id);
    const label = sep ? sep[2].trim() : id;
    items.push({ id, label });
  }
  return items;
}
function pricingHint(pricing, agent, modelId, at) {
  const slash = modelId.indexOf("/");
  const inferred = slash > 0 ? { provider: modelId.slice(0, slash), model: modelId.slice(slash + 1) } : inferProviderForModel(modelId);
  const provider = inferred.provider === "unknown" ? AGENT_DEFAULT_PROVIDER[agent] ?? "unknown" : inferred.provider;
  const row = priceFor([...pricing], provider, inferred.model, at);
  return row ? { input: row.inputPerMillionUsd, output: row.outputPerMillionUsd } : void 0;
}
function readCache(file) {
  try {
    const parsed = JSON.parse(readFileSync4(file, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function toOptions(agent, items, pricing, at) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const hint = pricingHint(pricing, agent, item.id, at);
    out.push({
      id: item.id,
      label: item.label,
      value: `agent:${agent}/${item.id}`,
      source: item.source,
      ...item.note ? { note: item.note } : {},
      ...hint ? { pricing: hint } : {}
    });
  }
  return out;
}
function piModelCatalog(pricing = DEFAULT_PRICING, at = /* @__PURE__ */ new Date()) {
  const rows = [...pricing];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const row of rows) {
    const value = `${row.provider}/${row.model}`;
    if (seen.has(value) || isTierModelId(row.model)) continue;
    seen.add(value);
    const active2 = priceFor(rows, row.provider, row.model, at) ?? row;
    out.push({
      id: value,
      label: `${row.model} ($${active2.inputPerMillionUsd}/$${active2.outputPerMillionUsd})`,
      value,
      source: "curated",
      group: row.provider,
      pricing: { input: active2.inputPerMillionUsd, output: active2.outputPerMillionUsd }
    });
  }
  return out;
}
async function discoverAgentModels(options = {}) {
  const now = options.now ?? Date.now;
  const at = new Date(now());
  const pricing = options.pricing ?? DEFAULT_PRICING;
  const dir2 = options.home ?? shepherdHome();
  const cachePath = path4.join(dir2, AGENT_MODELS_CACHE_FILE);
  const cache = readCache(cachePath);
  const entries = { ...cache.entries ?? {} };
  let cacheDirty = false;
  const run = options.run ?? (async (file, args, timeoutMs) => (await execFileAsync(file, args, { timeout: timeoutMs, maxBuffer: DISCOVER_MAX_BUFFER })).stdout);
  const targets = options.agent ? [options.agent] : Object.keys(CURATED);
  const agents = {};
  for (const agent of targets) {
    const probe = LIVE_PROBES[agent];
    const curated = (CURATED[agent] ?? []).map((item) => ({ ...item, source: "curated" }));
    if (!probe) {
      agents[agent] = { source: "curated", models: toOptions(agent, curated, pricing, at) };
      continue;
    }
    const cached = !options.refresh ? entries[agent] : void 0;
    const ttl = cached?.ok ? LIVE_CACHE_MS : ERROR_CACHE_MS;
    const fresh = cached && typeof cached.at === "number" && now() >= cached.at && now() - cached.at < ttl;
    let liveItems = [];
    let smart;
    let source;
    let missing = false;
    if (fresh) {
      liveItems = cached.items ?? [];
      smart = cached.smart;
      source = cached.ok ? "cache" : "unavailable";
      missing = cached.missing === true;
    } else {
      try {
        const stdout = await run(probe.cmd, probe.args, DISCOVER_TIMEOUT_MS);
        if (agent === "cursor-agent") {
          const parsed = parseCursorListModels(stdout);
          smart = parsed.smart;
          liveItems = parsed.items;
        } else if (agent === "codex") {
          liveItems = parseCodexModelCatalog(stdout);
        } else {
          liveItems = parseGenericModelList(stdout);
        }
        source = "live";
        entries[agent] = { at: now(), ok: true, ...smart !== void 0 ? { smart } : {}, items: liveItems };
      } catch (error) {
        source = "unavailable";
        missing = error?.code === "ENOENT";
        if (agent === "cursor-agent") smart = false;
        entries[agent] = { at: now(), ok: false, ...missing ? { missing } : {}, ...smart !== void 0 ? { smart } : {}, items: [] };
      }
      cacheDirty = true;
    }
    if (agent === "cursor-agent") {
      const merged = [
        { id: "auto", label: "Auto (Cursor router)", note: "included router", source: "curated" }
      ];
      if (smart) {
        for (const setting of CURSOR_SMART_SETTINGS) {
          merged.push({
            id: `auto-smart[optimize_for=${setting}]`,
            label: `Auto-Smart (${setting})`,
            note: "Teams/Enterprise router",
            source: source === "live" ? "live" : "curated"
          });
        }
      }
      for (const item of liveItems) {
        if (item.id === "auto" || item.id === "auto-smart") continue;
        merged.push({ id: item.id, label: item.label, source: "live" });
      }
      agents[agent] = { source, ...missing ? { missing: true } : {}, smart: !!smart, models: toOptions(agent, merged, pricing, at) };
    } else {
      const authoritative = agent === "codex" && (source === "live" || source === "cache") && liveItems.length > 0;
      const merged = [
        ...liveItems.map((item) => ({ ...item, source: "live" })),
        ...authoritative ? [] : curated
      ];
      agents[agent] = { source, ...missing ? { missing: true } : {}, models: toOptions(agent, merged, pricing, at) };
    }
  }
  if (cacheDirty) {
    try {
      atomicWrite(cachePath, JSON.stringify({ entries }, null, 2));
    } catch {
    }
  }
  return { ok: true, agents, piModels: piModelCatalog(pricing, at) };
}

// src/orchestrator/machine.ts
var ACTIVE = [
  "PLANNING",
  "AWAITING_PLAN_APPROVAL",
  "IMPLEMENTING",
  "REVIEWING"
];
var EDGES = {
  IDLE: ["PLANNING", "PAUSED"],
  PLANNING: ["AWAITING_PLAN_APPROVAL", "FAILED", "BLOCKED", "PAUSED"],
  AWAITING_PLAN_APPROVAL: ["IMPLEMENTING", "PLANNING", "AWAITING_PLAN_APPROVAL", "PAUSED", "FAILED", "BLOCKED"],
  IMPLEMENTING: ["REVIEWING", "COMPLETE", "IMPLEMENTING", "AWAITING_PLAN_APPROVAL", "FAILED", "BLOCKED", "PAUSED"],
  REVIEWING: ["IMPLEMENTING", "AWAITING_PLAN_APPROVAL", "FAILED", "BLOCKED", "PAUSED"],
  COMPLETE: ["IDLE", "PLANNING"],
  FAILED: ["IDLE", "PLANNING", "IMPLEMENTING", "PAUSED"],
  BLOCKED: ["PAUSED", "PLANNING", "IMPLEMENTING", "AWAITING_PLAN_APPROVAL", "IDLE"],
  PAUSED: []
};
function canTransition(from, to, state) {
  if (to === "COMPLETE" && from !== "COMPLETE") return true;
  if (from === to && from !== "PAUSED") {
    return EDGES[from].includes(to) || from === "IMPLEMENTING" || from === "AWAITING_PLAN_APPROVAL";
  }
  if (from === "PAUSED") {
    return to === state?.pausedFrom || to === "FAILED" || to === "IDLE" || to === "PLANNING";
  }
  if (ACTIVE.includes(from) && (to === "PAUSED" || to === "BLOCKED" || to === "FAILED")) return true;
  return EDGES[from].includes(to);
}
function assertTransition(from, to, state) {
  if (!canTransition(from, to, state)) {
    throw new WorkflowError("ILLEGAL_TRANSITION", `Cannot move from ${from} to ${to}.`);
  }
}
function move(state, to, at, reason) {
  assertTransition(state.phase, to, state);
  const next = { ...state, phase: to, updatedAt: at, phaseEnteredAt: to === state.phase ? state.phaseEnteredAt : at };
  if (to === "PAUSED") next.pausedFrom = state.phase === "PAUSED" ? state.pausedFrom : state.phase;
  if (to !== "PAUSED") next.pausedFrom = void 0;
  if (to === "BLOCKED" || to === "FAILED" || to === "PAUSED") {
    if (reason) next.blockedReason = reason;
  } else {
    next.blockedReason = void 0;
  }
  return next;
}

// src/orchestrator/context.ts
function iso(ctx) {
  return ctx.now().toISOString();
}

// src/review/review.ts
function outdatedPass(review, head) {
  return Boolean(review?.passed && review.headSha && head && review.headSha !== head);
}
function isSetup(check) {
  return check.stage ? check.stage === "setup" : check.name.startsWith("setup: ");
}
var SECRET_DIFF = new RegExp(
  [
    String.raw`\bsk-[A-Za-z0-9_-]{20,}`,
    String.raw`\bAKIA[0-9A-Z]{16}\b`,
    String.raw`\bghp_[A-Za-z0-9]{20,}`,
    // Quoted literal values only, so `password = process.env.X` or `apiKey: string` do not match.
    String.raw`\bpassword\s*[:=]\s*["'][^"'\s]{4,}["']`,
    String.raw`\bapi[_-]?key\s*[:=]\s*["'][^"'\s]{8,}["']`,
    "BEGIN [A-Z ]*PRIVATE KEY"
  ].join("|"),
  "i"
);

// src/orchestrator/tasks.ts
var STOP_WORDS = new Set(
  "a an and are as at be but by can do does for from has have how i if in into is it its me my of on or our please so that the their then there these this those to us we want with would you your add make new need should could let lets just also some any".split(" ")
);
var NAME_MAX = 32;
var NAME_WORDS = 5;
function slugName(request) {
  let fenced = false;
  const line = request.split("\n").find((item) => {
    if (item.trim().startsWith("```")) fenced = !fenced;
    else if (!fenced && /[a-z0-9]/i.test(item)) return true;
    return false;
  }) ?? "";
  const words = line.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const meaningful = words.filter((word) => !STOP_WORDS.has(word));
  const pool = meaningful.length > 0 ? meaningful : words;
  let name = "";
  for (const word of pool.slice(0, NAME_WORDS)) {
    const next = name ? `${name}-${word}` : word;
    if (next.length > NAME_MAX) {
      if (!name) name = next.slice(0, NAME_MAX);
      break;
    }
    name = next;
  }
  return name;
}
function displayName(task) {
  return task.name || slugName(task.request) || task.taskId;
}
function listTasks(ctx) {
  const tasks = [];
  for (const id of ctx.store.listTaskIds()) {
    const task = ctx.store.load(id);
    if (task) tasks.push(task);
  }
  return tasks.sort((a, b) => a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : a.taskId < b.taskId ? 1 : -1);
}
function isClosed(task) {
  return task.phase === "COMPLETE";
}
function allTicketsDone(task) {
  const tickets = task.plan?.tickets ?? [];
  return tickets.length > 0 && tickets.every((ticket) => task.ticketRuns?.[ticket.id]?.status === "done");
}
function isFinished(task) {
  if (isClosed(task)) return true;
  return ["IMPLEMENTING", "REVIEWING"].includes(task.phase) && allTicketsDone(task) && task.review?.passed === true;
}
function unfinishedTasks(tasks) {
  return tasks.filter((task) => task.phase !== "IDLE" && !isFinished(task));
}
function closeTask(ctx, taskId, reason) {
  const at = iso(ctx);
  ctx.store.clearBuilding(taskId);
  return ctx.store.update(taskId, reason, (task) => ({ ...move(task, "COMPLETE", at, reason), closedAt: at, closedReason: reason }));
}
function stateText(state) {
  if (!state || state.phase === "IDLE") return "no active task";
  const reason = state.blockedReason ? ` (${state.blockedReason.replace(/\s+/g, " ").slice(0, 80)})` : "";
  switch (state.phase) {
    case "PLANNING":
      return `planning (${state.planning?.stage === "tickets" ? "writing tickets" : "interview"})`;
    case "AWAITING_PLAN_APPROVAL":
      return state.approvedVersion && state.approvedVersion === state.plan?.version ? "plan approved, run /build" : "plan draft, awaiting approval";
    case "COMPLETE":
      return "complete";
    case "BLOCKED":
    case "PAUSED":
    case "FAILED":
      return `${state.phase.toLowerCase()}${reason}`;
  }
  const runs = state.ticketRuns ?? {};
  const total = state.plan?.tickets?.length || Object.keys(runs).length;
  const finished = Object.values(runs).filter((run) => run.status === "done").length;
  const failed = Object.values(runs).filter((run) => run.status === "failed").length;
  if (!state.build && Object.keys(runs).length === 0) return "plan approved, run /build";
  if (state.build?.currentTicket) return `building ticket ${state.build.currentTicket} (${finished}/${total} done)`;
  if (failed > 0) return `stopped, ${finished} of ${total} tickets done, ${failed} failed; /build resumes`;
  if (state.review) {
    if (!state.review.passed) return "review blocked";
    return state.review.checks.some((check) => !isSetup(check)) ? "review passed" : "review passed \xB7 no checks ran";
  }
  if (finished >= total && total > 0) return `built, ${total} tickets done; run /review`;
  return `building, ${finished} of ${total} tickets done`;
}

// src/orchestrator/routing.ts
var RUNGS = ["low", "medium", "high"];
function modelFor(config, difficulty) {
  return parseTicketModel(config.models[difficulty], config);
}

// src/orchestrator/plan.ts
function assertGraph(groups) {
  const ids = /* @__PURE__ */ new Set();
  for (const group of groups) {
    if (ids.has(group.id)) throw new WorkflowError("PLAN_INVALID", `Duplicate task group id ${group.id}.`);
    ids.add(group.id);
  }
  waves(groups);
}
function waves(groups) {
  const pending = groups.map((group) => ({ ...group }));
  const done2 = /* @__PURE__ */ new Set();
  const ordered = [];
  while (pending.length > 0) {
    const ready = pending.filter((group) => group.dependsOn.every((dep) => done2.has(dep)));
    if (ready.length === 0) throw new WorkflowError("PLAN_CYCLE", "The task graph contains a cycle or a missing dependency.");
    ordered.push(ready);
    for (const group of ready) {
      done2.add(group.id);
      const index = pending.findIndex((item) => item.id === group.id);
      pending.splice(index, 1);
    }
  }
  return ordered;
}

// src/orchestrator/planning.ts
async function freezeApproval(ctx, state) {
  const plan = state.plan;
  const body = `${JSON.stringify(plan, null, 2)}
`;
  ctx.store.writeOnceText(state.taskId, `plan.v${plan.version}.approved.json`, body);
  const at = iso(ctx);
  return ctx.store.update(state.taskId, "plan approved", (task) => ({
    ...task,
    approvedVersion: task.plan?.version,
    lastApprovedVersion: Math.max(task.plan?.version ?? 0, task.lastApprovedVersion ?? 0),
    approvedAt: at,
    updatedAt: at
  }));
}

// src/review/risk.ts
var MIN_RISK = 5;
var SCORE_RULES = [
  "Rate every finding with two integers from 1 to 10. likelihood: how likely it is a real defect that will actually trigger (1 = very unlikely, a guess; 10 = certain).",
  "severity: how bad the damage is if it does trigger (1 = cosmetic; 10 = data loss or a security breach).",
  `Omit every finding you rate below ${MIN_RISK} combined (likelihood \xD7 severity); it is dropped from the report, as is any finding missing either score.`
].join("\n");

// src/runner/tab.ts
var READY_TIMEOUT_MS = 5 * 6e4;
var TURN_TIMEOUT_MS = 4 * 60 * 6e4;

// src/runner/pi-ticket.ts
var READY_TIMEOUT_MS2 = 2 * 6e4;

// src/orchestrator/tab-program.ts
var PI_READY_TIMEOUT_MS = 2 * 6e4;

// src/orchestrator/ticket-review-tab.ts
var MIN_REVIEW_MS = 15 * 6e4;

// src/orchestrator/build.ts
var ordinal = (n) => n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
function reviewLabel(run) {
  const last = run?.reviews?.[run.reviews.length - 1];
  if (!last) return "-";
  return last.verdict === "unavailable" ? "unavailable" : last.round > 1 ? `${last.verdict} (${ordinal(last.round)})` : last.verdict;
}

// src/providers/local-context.ts
var PROBE_TIMEOUT_MS = 2e3;
function serverOrigin(baseUrl) {
  return baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");
}
async function getJson(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) return void 0;
    return await response.json();
  } catch {
    return void 0;
  } finally {
    clearTimeout(timer);
  }
}
var positive = (value) => typeof value === "number" && Number.isInteger(value) && value > 0 ? value : void 0;
async function probeLocalContext(baseUrl, model, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? PROBE_TIMEOUT_MS;
  const origin = serverOrigin(baseUrl);
  const props = await getJson(fetchImpl, `${origin}/props`, timeoutMs);
  const llama = positive(props?.default_generation_settings?.n_ctx) ?? positive(props?.n_ctx);
  if (llama) return llama;
  const ps = await getJson(fetchImpl, `${origin}/api/ps`, timeoutMs);
  const wanted = model.toLowerCase();
  const loaded = ps?.models?.find((entry) => [entry.name, entry.model].some((name) => typeof name === "string" && name.toLowerCase() === wanted));
  return positive(loaded?.context_length);
}
function contextMismatch(model, configured, actual) {
  if (actual === void 0) return void 0;
  const told = configured ?? 128e3;
  if (told === actual) return void 0;
  const where = configured === void 0 ? `no contextWindow is set for it, so Pi assumes ${told}` : `local.models says contextWindow: ${told}`;
  const risk2 = told > actual ? "Pi may send more than the server keeps, which silently drops the start of the conversation" : "tickets are planned smaller than the server could take";
  return `The local server runs ${model} with a ${actual}-token context window, but ${where}: ${risk2}. Set contextWindow: ${actual} on its local.models entry.`;
}

// src/session-notes.ts
import { readdirSync as readdirSync3, realpathSync } from "node:fs";
import path5 from "node:path";
var repoSlug = (dir2) => dir2.replace(/[^A-Za-z0-9]/g, "-");
function pathForms2(dir2) {
  const forms = /* @__PURE__ */ new Set([path5.resolve(dir2)]);
  try {
    forms.add(realpathSync(dir2));
  } catch {
  }
  return [...forms];
}
function belongsToRepo(note, commonRoots, slugs) {
  if (typeof note.repo === "string" && note.repo.length > 0) {
    return pathForms2(note.repo).some((form) => commonRoots.has(form));
  }
  if (typeof note.transcriptPath === "string" && note.transcriptPath.length > 0) {
    return slugs.has(path5.basename(path5.dirname(note.transcriptPath)));
  }
  return false;
}
function latestRepoNote(shepherd, scope) {
  const commonRoots = new Set(pathForms2(scope.commonRoot));
  const slugs = new Set([...pathForms2(scope.commonRoot), ...pathForms2(scope.root)].map(repoSlug));
  let best;
  let bestTime = -Infinity;
  try {
    for (const name of readdirSync3(path5.join(shepherd, "sessions"))) {
      if (!name.endsWith(".json") || name.endsWith(".pending.json") || name.endsWith(".compact.json")) continue;
      const candidate = readJson(path5.join(shepherd, "sessions", name));
      if (!candidate || !belongsToRepo(candidate, commonRoots, slugs)) continue;
      const t = candidate.lastTurnEnd ? Date.parse(candidate.lastTurnEnd) : NaN;
      if (Number.isFinite(t) && t > bestTime) {
        bestTime = t;
        best = candidate;
      }
    }
  } catch {
    return void 0;
  }
  return best;
}
function contextInfo(note, config, now) {
  if (!note || typeof note.contextTokens !== "number" || note.contextTokens <= 0 || !note.lastTurnEnd) return void 0;
  const ended = Date.parse(note.lastTurnEnd);
  if (!Number.isFinite(ended)) return void 0;
  const idleMs = Math.max(0, now.getTime() - ended);
  if (idleMs > 24 * 60 * 6e4) return void 0;
  const thresholdMs = Math.max(1, config.budgets.idleWarnMinutes || 5) * 6e4;
  return {
    contextTokens: note.contextTokens,
    warm: idleMs < thresholdMs,
    idleMinutes: Math.round(idleMs / 6e4),
    ...note.model ? { model: note.model } : {}
  };
}

// src/cli/shepherd-config.ts
var execFileAsync2 = promisify2(execFile2);
var LOCAL_PRESETS = [
  { name: "llama.cpp", baseUrl: "http://127.0.0.1:8080/v1" },
  { name: "Ollama", baseUrl: "http://127.0.0.1:11434/v1" },
  { name: "LM Studio", baseUrl: "http://127.0.0.1:1234/v1" }
];
var SET_KEYS = ["models.low", "models.medium", "models.high", "models.review", "advisor.model", "local.baseUrl", "budgets.taskUsd", "budgets.dailyUsd", "budgets.idleAction", "review.reviewers"];
var PHASE_LABELS = { PLANNING: "plan", AWAITING_PLAN_APPROVAL: "plan", IMPLEMENTING: "build", REVIEWING: "review" };
var RECENT_CLOSED = 8;
function isRecord2(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}
function messageOf2(error) {
  return redact(error instanceof Error && error.message ? error.message : String(error));
}
function refuse(error, extra = {}) {
  return { ok: false, error: redact(error), ...extra };
}
function round(usd) {
  return Math.round(usd * 1e6) / 1e6;
}
function readRaw(file) {
  try {
    const parsed = (0, import_yaml2.parse)(readFileSync5(file, "utf8"));
    return isRecord2(parsed) ? parsed : void 0;
  } catch {
    return void 0;
  }
}
function gitWorktreeRoots(cwd) {
  try {
    const out = execFileSync("git", ["rev-parse", "--show-toplevel", "--git-common-dir", "--git-dir", "--revs-only", "HEAD"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    const [top, commonRaw, dirRaw, head] = out.trim().split(/\r?\n/);
    const root = top?.trim() || cwd;
    const resolvedCommon = commonRaw ? path6.resolve(cwd, commonRaw.trim()) : path6.join(root, ".git");
    const commonRoot = path6.basename(resolvedCommon) === ".git" ? path6.dirname(resolvedCommon) : root;
    const gitDir = dirRaw ? path6.resolve(cwd, dirRaw.trim()) : path6.join(root, ".git");
    const isWorktree = path6.resolve(gitDir) !== path6.resolve(resolvedCommon);
    return { root, commonRoot, isWorktree, head, ...isWorktree ? { activePointer: path6.join(gitDir, "shepherd-active.json") } : {} };
  } catch {
    return { root: cwd, commonRoot: cwd, isWorktree: false };
  }
}
function effective(cwd) {
  const roots = gitWorktreeRoots(cwd);
  const { root, commonRoot, isWorktree } = roots;
  const { userPath, projectPath: ownProjectPath } = configPaths(root);
  const projectPath = !existsSync4(ownProjectPath) && isWorktree ? configPaths(commonRoot).projectPath : ownProjectPath;
  const paths = { userPath, projectPath };
  const user = existsSync4(userPath) ? readRaw(userPath) : void 0;
  const project = existsSync4(projectPath) ? readRaw(projectPath) : void 0;
  try {
    return { roots, paths, config: loadConfig(root, isWorktree ? commonRoot : void 0), errors: [], user, project };
  } catch (error) {
    const config = parseConfig("");
    config.models = { ...config.models };
    config.budgets = { ...config.budgets };
    if (isRecord2(user?.models)) {
      for (const key of MODEL_KEYS) if (typeof user.models[key] === "string") config.models[key] = user.models[key];
    }
    if (isRecord2(user?.advisor) && typeof user.advisor.model === "string") config.advisor = { ...config.advisor, model: user.advisor.model };
    if (isRecord2(user?.budgets)) {
      for (const key of ["taskUsd", "dailyUsd"]) if (typeof user.budgets[key] === "number") config.budgets[key] = user.budgets[key];
    }
    if (isRecord2(user?.agents)) config.agents = user.agents;
    if (isRecord2(user?.local) && typeof user.local.baseUrl === "string") {
      const models = Array.isArray(user.local.models) ? user.local.models.filter((m) => isRecord2(m) && typeof m.id === "string" && typeof m.contextWindow === "number") : [];
      config.local = { baseUrl: user.local.baseUrl, models };
    }
    return { roots, paths, config, errors: [messageOf2(error)], user, project };
  }
}
function fileView(file) {
  const view = { path: file, display: displayPath(file), exists: existsSync4(file), sha256: sha256("") };
  if (view.exists) {
    try {
      view.sha256 = sha256(readFileSync5(file, "utf8"));
    } catch (error) {
      view.readError = messageOf2(error);
    }
  }
  return view;
}
function contextFor(cwd, { roots, config } = effective(cwd)) {
  const { commonRoot, activePointer } = roots;
  return { cwd, config, store: new TaskStore(path6.join(commonRoot, config.workspaceDir), activePointer), now: () => /* @__PURE__ */ new Date() };
}
function modelRow(key, eff) {
  const { config } = eff;
  const value = config.models[key];
  const userModels = isRecord2(eff.user?.models) ? eff.user.models : void 0;
  const projectModels = isRecord2(eff.project?.models) ? eff.project.models : void 0;
  const source = projectModels ? key in projectModels ? "project" : "default" : userModels && key in userModels ? "user" : "default";
  return describeModel(value, source, config);
}
function advisorRow(eff) {
  const { config } = eff;
  const userAdvisor = isRecord2(eff.user?.advisor) ? eff.user.advisor : void 0;
  const projectAdvisor = isRecord2(eff.project?.advisor) ? eff.project.advisor : void 0;
  const source = projectAdvisor ? "model" in projectAdvisor ? "project" : "default" : userAdvisor && "model" in userAdvisor ? "user" : "default";
  const set = config.advisor.model !== void 0;
  return { ...describeModel(config.advisor.model ?? config.models.review, source, config), set, shadowedByProject: !!projectAdvisor };
}
function describeModel(value, source, config) {
  const row = { value, source, kind: "pi" };
  let problem = ticketModelProblem(value, config);
  try {
    const parsed = parseTicketModel(value, config);
    if (parsed.kind === "agent") {
      row.kind = "agent";
      row.agent = parsed.name;
      if (parsed.model) row.agentModel = parsed.model;
    } else if (parsed.provider === "local") {
      row.kind = "local";
      row.id = parsed.id;
      if (!problem && !(config.local?.models ?? []).some((m) => m.id === parsed.id)) {
        problem = config.local ? `The local server config does not list ${parsed.id}. Add it under Local model.` : "No local server is configured. Set one up under Local model.";
      }
    } else {
      row.provider = parsed.provider;
      row.id = parsed.id;
    }
  } catch {
    if (value.startsWith("agent:")) row.kind = "agent";
  }
  if (problem) row.problem = problem;
  return row;
}
function planView(task, active2, spend) {
  const runs = Object.values(task.ticketRuns ?? {});
  const total = (task.plan?.tickets ?? []).length || runs.length;
  const known = spend?.knownUsd ?? 0;
  return {
    id: task.taskId,
    name: displayName(task),
    state: stateText(task),
    phase: task.phase,
    approved: Boolean(task.plan && task.approvedVersion === task.plan.version),
    closed: isClosed(task),
    active: task.taskId === active2,
    ticketsDone: runs.filter((run) => run.status === "done").length,
    ticketsTotal: total,
    ticketsFailed: runs.filter((run) => run.status === "failed").length,
    ...task.build?.branch ? { branch: task.build.branch } : {},
    ...task.worktree?.path ? { worktree: task.worktree.path } : {},
    updatedAt: task.updatedAt,
    spendUsd: round(known + (spend?.estimatedUnknownUsd ?? 0)),
    knownUsd: known,
    unknown: spend?.unknown ?? 0
  };
}
function bucketRow(name, bucket) {
  return { name, knownUsd: bucket.knownUsd, unknown: bucket.unknown, estimatedUnknownUsd: bucket.estimatedUnknownUsd ?? 0, spendUsd: round(bucket.knownUsd + (bucket.estimatedUnknownUsd ?? 0)) };
}
function breakdown(records, config) {
  const options = { pricing: config.pricing, unknownCallUsd: config.budgets.unknownCallUsd };
  const groups = /* @__PURE__ */ new Map();
  for (const record of records) {
    const key = `${record.provider}/${record.model}`;
    groups.set(key, [...groups.get(key) ?? [], record]);
  }
  const byModel = [...groups].map(([name, rows]) => {
    const total = summarize(rows, options);
    return bucketRow(name, { knownUsd: total.knownUsd, unknown: total.unknownRecords, estimatedUnknownUsd: total.estimatedUnknownUsd });
  });
  const phases = {};
  for (const [phase, bucket] of Object.entries(summarize(records, options).byPhase)) {
    const label = PHASE_LABELS[phase] ?? "other";
    const into = phases[label] ?? { knownUsd: 0, unknown: 0, estimatedUnknownUsd: 0 };
    phases[label] = { knownUsd: round(into.knownUsd + bucket.knownUsd), unknown: into.unknown + bucket.unknown, estimatedUnknownUsd: round((into.estimatedUnknownUsd ?? 0) + (bucket.estimatedUnknownUsd ?? 0)) };
  }
  const byPhase = ["plan", "build", "review", "other"].filter((label) => label in phases).map((label) => bucketRow(label, phases[label]));
  return { byModel: byModel.sort((a, b) => b.spendUsd - a.spendUsd), byPhase };
}
function scopeView(records, limitUsd, config) {
  const summary = summarize(records, { pricing: config.pricing, unknownCallUsd: config.budgets.unknownCallUsd });
  return {
    knownUsd: summary.knownUsd,
    estimatedUnknownUsd: summary.estimatedUnknownUsd,
    spendUsd: round(summary.knownUsd + summary.estimatedUnknownUsd),
    apiEquivalentUsd: round(summary.apiEquivalentUsd),
    tokens: summary.tokens,
    // Calls whose cost is unknown: a model with no pricing row, or an agent that is not metered.
    unknown: summary.unknownRecords,
    notMetered: summary.notMeteredRecords,
    limitUsd,
    status: budgetStatusFor(summary, limitUsd, config.budgets.softWarningRatio),
    ...breakdown(records, config)
  };
}
function activeTicketViews(task) {
  if (!task?.plan?.tickets?.length) return [];
  return task.plan.tickets.map((ticket) => {
    const run = task.ticketRuns?.[ticket.id];
    const running = task.build?.currentTicket === ticket.id;
    return {
      id: ticket.id,
      title: ticket.title,
      difficulty: ticketDifficulty(ticket),
      status: running ? "in-progress" : run?.status ?? "pending",
      ...run?.provider && run.model ? { model: ranModelText(run.provider, run.model) } : {},
      review: reviewLabel(run),
      ...run ? { costUsd: run.costUsd, ...run.notMetered ? { notMetered: true } : {} } : {},
      ...run?.elapsedMs !== void 0 ? { elapsedMs: run.elapsedMs } : {},
      ...run?.commit ? { commit: run.commit.slice(0, 7) } : {},
      ...run?.error ? { error: run.error } : {}
    };
  });
}
function approvalModelName(config, difficulty) {
  try {
    return modelText(modelFor(config, difficulty));
  } catch {
    const raw = config.models?.[difficulty];
    return typeof raw === "string" && raw.trim() ? raw.trim() : "unconfigured";
  }
}
function approvalView(task, config) {
  if (!task || task.phase !== "AWAITING_PLAN_APPROVAL" || !task.plan || task.approvedVersion === task.plan.version) {
    return null;
  }
  const tickets = task.plan.tickets ?? [];
  const counts = /* @__PURE__ */ new Map();
  for (const ticket of tickets) {
    const difficulty = ticketDifficulty(ticket);
    counts.set(difficulty, (counts.get(difficulty) ?? 0) + 1);
  }
  const models = RUNGS.flatMap((difficulty) => {
    const count = counts.get(difficulty);
    if (!count) return [];
    return [{ difficulty, model: approvalModelName(config, difficulty), count }];
  });
  return {
    version: task.plan.version,
    tickets: tickets.length,
    models
  };
}
function findPlanFile(cwd, store, task) {
  if (!task) return null;
  const mirrored = path6.join(cwd, "_plans", `${displayName(task)}.md`);
  if (existsSync4(mirrored)) return mirrored;
  const internal = path6.join(store.taskDir(task.taskId), "plan.md");
  return existsSync4(internal) ? internal : null;
}
function findLatestReviewFile(store, task) {
  if (task) {
    const taskRev = path6.join(store.taskDir(task.taskId), "reports", "review.md");
    if (existsSync4(taskRev)) return taskRev;
  }
  const dir2 = path6.join(store.root, "reports");
  try {
    const md = readdirSync4(dir2).filter((name) => name.startsWith("review-") && name.endsWith(".md")).sort().at(-1);
    return md ? path6.join(dir2, md) : null;
  } catch {
    return null;
  }
}
function show(cwd) {
  const eff = effective(cwd);
  const { config, paths, roots: { root, commonRoot, head } } = eff;
  const ctx = contextFor(cwd, eff);
  const now = /* @__PURE__ */ new Date();
  const shepherd = shepherdHome();
  const workspace = path6.join(commonRoot, config.workspaceDir);
  const stored = ctx.store.readActive();
  const tasks = listTasks(ctx);
  const records = ctx.store.readLedger();
  const dayKey = makeDayKey(config.budgets.timeZone);
  const todayRecords = dailyRecordsOf([...registeredRepos(shepherd), workspace], now, config.budgets.timeZone);
  const spendByTask = summarize(records, { pricing: config.pricing, unknownCallUsd: config.budgets.unknownCallUsd }).byTask;
  const plans = [...tasks.filter((task) => !isClosed(task)), ...tasks.filter(isClosed).slice(0, RECENT_CLOSED)].map((task) => planView(task, stored, spendByTask[task.taskId]));
  const active2 = plans.find((plan) => plan.active && !plan.closed);
  const activeTaskObj = active2 ? tasks.find((t) => t.taskId === active2.id) : void 0;
  const reviewStale = outdatedPass(activeTaskObj?.review, head);
  if (active2 && reviewStale && !activeTaskObj?.build?.currentTicket) active2.state = "Review outdated \xB7 run review";
  const agents = agentTable(config);
  const agentsBilling = Object.fromEntries(Object.entries(agents).map(([name, def]) => [name, def.billing ?? "api"]));
  const buildClaimRunning = !!activeTaskObj && Boolean(ctx.store.liveBuildClaim(activeTaskObj.taskId));
  return {
    ok: true,
    cwd,
    models: Object.fromEntries(MODEL_KEYS.map((key) => [key, modelRow(key, eff)])),
    modelsShadowedByProject: isRecord2(eff.project?.models),
    advisor: advisorRow(eff),
    reviewReviewers: (config.review.reviewers ?? []).map((spec) => normalizeReviewerSpec(spec)),
    local: {
      configured: !!config.local,
      baseUrl: config.local?.baseUrl ?? "",
      ...config.local?.apiKeyEnv ? { apiKeyEnv: config.local.apiKeyEnv } : {},
      models: config.local?.models ?? [],
      presets: LOCAL_PRESETS
    },
    agents: Object.keys(agents),
    agentsWithModelFlag: Object.entries(agents).filter(([, def]) => !!def.modelFlag).map(([name]) => name),
    agentsBilling,
    budgets: {
      taskUsd: config.budgets.taskUsd,
      dailyUsd: config.budgets.dailyUsd,
      idleAction: config.budgets.idleAction ?? "warn",
      shadowedByProject: isRecord2(eff.project?.budgets)
    },
    plans,
    approval: approvalView(activeTaskObj, config),
    activeTickets: activeTicketViews(activeTaskObj),
    buildClaimRunning,
    liveBuild: buildClaimRunning || !!activeTaskObj && ctx.store.buildInProgress(activeTaskObj.taskId),
    planFile: findPlanFile(commonRoot, ctx.store, activeTaskObj),
    latestReviewFile: findLatestReviewFile(ctx.store, activeTaskObj),
    reviewStale,
    reviewPassed: reviewStale ? null : activeTaskObj?.review?.passed ?? null,
    reviewFindings: activeTaskObj?.review ? activeTaskObj.review.findings.length + (activeTaskObj.review.modelReview?.findings.length ?? 0) + (activeTaskObj.review.carried?.length ?? 0) : 0,
    sessionContext: contextInfo(latestRepoNote(shepherd, { commonRoot, root }), config, now) ?? null,
    costs: {
      today: scopeView(todayRecords.length > 0 ? todayRecords : recordsForDay(records, now, dayKey), config.budgets.dailyUsd, config),
      plan: active2 ? { id: active2.id, name: active2.name, ...scopeView(records.filter((record) => record.taskId === active2.id), config.budgets.taskUsd, config) } : null,
      // provider/model pairs in the ledger with no pricing row (a local model is a known $0).
      unpriced: unpricedModels(records, config.pricing).filter((name) => !name.startsWith("local/"))
    },
    warnings: (config.warnings ?? []).map(redact),
    errors: eff.errors,
    files: {
      user: fileView(paths.userPath),
      project: { path: paths.projectPath, display: displayPath(paths.projectPath), exists: existsSync4(paths.projectPath) },
      workspace
    }
  };
}
function indentOf(text) {
  let min;
  for (const line of text.split("\n")) {
    const m = /^( +)[^\s#]/.exec(line);
    if (m && (min === void 0 || m[1].length < min)) min = m[1].length;
  }
  return min ?? 2;
}
function ensureMap(doc, key) {
  const node = doc.get(key, true);
  if ((0, import_yaml2.isScalar)(node) && (node.value === null || node.value === void 0)) doc.set(key, doc.createNode({}));
}
function unsetKey(doc, parts) {
  doc.deleteIn(parts);
  const parent = doc.getIn(parts.slice(0, -1), true);
  if (parts.length === 1 || !(0, import_yaml2.isMap)(parent) || parent.items.length > 0 || !(0, import_yaml2.isMap)(doc.contents)) return;
  const items = doc.contents.items;
  const at = items.findIndex((pair) => (0, import_yaml2.isScalar)(pair.key) && pair.key.value === parts[0]);
  const above = items[at]?.key?.commentBefore;
  doc.deleteIn(parts.slice(0, -1));
  if (!above) return;
  const next = items[at]?.key;
  if (next && typeof next === "object") next.commentBefore = next.commentBefore ? `${above}
${next.commentBefore}` : above;
  else doc.commentBefore = doc.commentBefore ? `${doc.commentBefore}
${above}` : above;
}
function paddedFlow(text) {
  return (text.match(/[[{] \S/g) ?? []).length >= (text.match(/[[{][^\s\]}]/g) ?? []).length;
}
function editUserFile(cwd, expect, apply) {
  const file = configPaths(cwd).userPath;
  const display = displayPath(file);
  try {
    const before = existsSync4(file) ? readFileSync5(file, "utf8") : "";
    if (expect !== void 0 && expect !== sha256(before)) return refuse(`${display} changed since it was read; refresh and try again`);
    const crlf = before.includes("\r\n");
    const work = crlf ? before.replace(/\r\n/g, "\n") : before;
    const doc = (0, import_yaml2.parseDocument)(work);
    if (doc.errors.length > 0) return refuse(`${display} cannot be edited: ${doc.errors[0].message.split("\n")[0]}`);
    if (doc.contents !== null && !(0, import_yaml2.isMap)(doc.contents)) return refuse(`${display} is not a YAML mapping`);
    let note;
    try {
      note = apply(doc);
    } catch (error) {
      return refuse(error instanceof Error ? error.message : String(error));
    }
    const text = doc.toString({ lineWidth: 0, indent: indentOf(work), flowCollectionPadding: paddedFlow(work) });
    if (containsSecret(text)) return refuse("That would put a secret in the config file; shepherd config never holds secrets. Nothing was written.");
    try {
      parseConfig(text, display);
    } catch (error) {
      return refuse(`${display} would be rejected: ${messageOf2(error)}`);
    }
    const after = crlf ? text.replace(/\n/g, "\r\n") : text;
    const changed = after !== before;
    if (changed) atomicWrite(file, after);
    return { ok: true, changed, ...note ? { note } : {} };
  } catch (error) {
    return refuse(messageOf2(error));
  }
}
function withShow(cwd, result) {
  return result.ok === true ? { ...show(cwd), ...result } : result;
}
function setKey(cwd, key, value, expect) {
  const billingMatch = /^agents\.([A-Za-z0-9_-]+)\.billing$/.exec(key);
  if (!SET_KEYS.includes(key) && !billingMatch) {
    return refuse(`${key} is not a setting this tool edits (${SET_KEYS.join(", ")}, agents.<name>.billing)`);
  }
  const parts = key.split(".");
  const text = value.trim();
  let parsed;
  if (billingMatch) {
    if (text !== "") {
      if (text !== "api" && text !== "subscription") return refuse(`${key} must be "api" or "subscription"`);
      parsed = text;
    }
  } else if (key === "budgets.idleAction") {
    if (text !== "") {
      if (text !== "warn" && text !== "block" && text !== "off") return refuse(`${key} must be "warn", "block", or "off"`);
      parsed = text;
    }
  } else if (key === "review.reviewers") {
    if (text !== "") {
      const cfg = effective(cwd).config;
      let items;
      if (text.startsWith("[")) {
        try {
          const raw = JSON.parse(text);
          if (!Array.isArray(raw)) return refuse("review.reviewers must be a JSON array or comma-separated list");
          items = raw;
        } catch {
          return refuse("review.reviewers is not valid JSON");
        }
      } else {
        items = text.split(",").map((s) => s.trim()).filter(Boolean);
      }
      for (const item of items) {
        const model = typeof item === "string" ? item : item?.model;
        if (typeof model !== "string" || !model.trim()) return refuse("Each reviewer needs a non-empty model");
        const problem = ticketModelProblem(model, cfg);
        if (problem) return refuse(`review.reviewers (${model}): ${problem}`);
      }
      parsed = items.length > 0 ? items : void 0;
    }
  } else if (key.startsWith("models.") || key === "advisor.model") {
    if (text !== "") {
      const problem = ticketModelProblem(text, effective(cwd).config);
      if (problem) return refuse(`${key}: ${problem}`);
      parsed = text;
    }
  } else if (key.startsWith("budgets.")) {
    if (text !== "") {
      const n = Number(text);
      if (!Number.isFinite(n) || n <= 0) return refuse(`${key} must be a number greater than 0`);
      parsed = n;
    }
  } else {
    if (text === "") return refuse("local.baseUrl cannot be empty");
    parsed = text;
  }
  const result = editUserFile(cwd, expect, (doc) => {
    if (parsed === void 0) {
      unsetKey(doc, parts);
      return void 0;
    }
    if (key === "local.baseUrl" && !(0, import_yaml2.isMap)(doc.get("local", true))) throw new Error("There is no local server config yet: use Detect, then Add a model, which creates it with this URL.");
    ensureMap(doc, parts[0]);
    if (parts.length === 3) {
      const sub = doc.getIn(parts.slice(0, 2), true);
      if (!(0, import_yaml2.isMap)(sub)) doc.setIn(parts.slice(0, 2), doc.createNode({}));
    }
    doc.setIn(parts, Array.isArray(parsed) ? doc.createNode(parsed) : parsed);
    return void 0;
  });
  return withShow(cwd, result);
}
function localModelItems(doc) {
  const models = doc.getIn(["local", "models"], true);
  return Array.isArray(models?.items) ? models.items : [];
}
function localAdd(cwd, id, contextWindow, expect, baseUrl) {
  if (id.trim() === "" || /\s/.test(id)) return refuse("The model id must be a non-empty string without spaces");
  if (!Number.isInteger(contextWindow) || contextWindow < 4096) return refuse("contextWindow must be a whole number of at least 4096 (what the server runs the model with)");
  const result = editUserFile(cwd, expect, (doc) => {
    if (!(0, import_yaml2.isMap)(doc.get("local", true))) {
      if (!baseUrl) throw new Error("There is no local server config yet: enter the server URL first.");
      doc.set("local", doc.createNode({ baseUrl, models: [{ id, contextWindow }] }));
      return void 0;
    }
    const list = localModelItems(doc);
    const at = list.findIndex((item) => (0, import_yaml2.isMap)(item) && item.get("id") === id);
    if (at >= 0) doc.setIn(["local", "models", at, "contextWindow"], contextWindow);
    else if (list.length > 0) doc.addIn(["local", "models"], doc.createNode({ id, contextWindow }));
    else doc.setIn(["local", "models"], doc.createNode([{ id, contextWindow }]));
    return void 0;
  });
  return withShow(cwd, result);
}
function localRemove(cwd, id, expect) {
  const result = editUserFile(cwd, expect, (doc) => {
    const list = localModelItems(doc);
    const at = list.findIndex((item) => (0, import_yaml2.isMap)(item) && item.get("id") === id);
    if (at < 0) throw new Error(`${id} is not in local.models`);
    if (list.length === 1) throw new Error("local.models cannot be empty; edit the local section in the file to remove the server");
    doc.deleteIn(["local", "models", at]);
    const models = effective(cwd).config.models;
    const used = MODEL_KEYS.filter((key) => models[key] === `local/${id}`);
    return used.length > 0 ? `models.${used.join(", models.")} still names local/${id}` : void 0;
  });
  return withShow(cwd, result);
}
async function getModels(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();
  try {
    const response = await fetchImpl(`${url}/models`, { signal: controller.signal });
    if (!response.ok) return void 0;
    const body = await response.json();
    if (!Array.isArray(body.data)) return void 0;
    return body.data.map((item) => isRecord2(item) && typeof item.id === "string" ? item.id : "").filter(Boolean);
  } catch {
    return void 0;
  } finally {
    clearTimeout(timer);
  }
}
async function localDetect(baseUrl, options = {}) {
  let url;
  try {
    url = new URL(baseUrl.trim());
  } catch {
    return refuse("That is not a URL (for example http://127.0.0.1:8080/v1)");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return refuse("The URL must start with http:// or https://");
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 3e3;
  const given = url.toString().replace(/\/+$/, "");
  const candidates = /\/v1$/.test(given) ? [given] : [given, `${given}/v1`];
  for (const candidate of candidates) {
    const ids = await getModels(fetchImpl, candidate, timeoutMs);
    if (!ids) continue;
    const configured = options.configured ?? [];
    const models = await Promise.all(
      [...new Set(ids)].slice(0, 30).map(async (id) => {
        const contextWindow = await probeLocalContext(candidate, id, { fetchImpl, timeoutMs });
        const have = configured.find((m) => m.id === id);
        const mismatch = have ? contextMismatch(id, have.contextWindow, contextWindow) : void 0;
        return { id, ...contextWindow ? { contextWindow } : {}, ...have ? { configured: have.contextWindow } : {}, ...mismatch ? { mismatch } : {} };
      })
    );
    return { ok: true, reachable: true, baseUrl: candidate, origin: serverOrigin(candidate), models };
  }
  return { ok: true, reachable: false, baseUrl: given, models: [], error: `No answer from ${candidates.map((c) => `${c}/models`).join(" or ")}` };
}
var CURSOR_SMART_SETTINGS2 = ["cost", "balanced", "intelligence"];
var CURSOR_CACHE_FILE = "cursor-models.json";
var CURSOR_CACHE_MS = 60 * 6e4;
var CURSOR_LIST_TIMEOUT_MS = 4e3;
function listsAutoSmart(output) {
  const plain = output.replace(/\u001b\[[0-9;?]*[A-Za-z]/g, "");
  return /(?<![\w-])auto-smart(?![\w-])/.test(plain);
}
async function cursorModels(options = {}) {
  const now = options.now ?? Date.now;
  const dir2 = options.home ?? shepherdHome();
  const cache = path6.join(dir2, CURSOR_CACHE_FILE);
  let smart;
  let source = "cache";
  try {
    const saved = JSON.parse(readFileSync5(cache, "utf8"));
    if (typeof saved.at === "number" && typeof saved.smart === "boolean" && now() - saved.at < CURSOR_CACHE_MS && now() >= saved.at) smart = saved.smart;
  } catch {
    smart = void 0;
  }
  if (smart === void 0) {
    source = "cursor-agent";
    const run = options.run ?? (async (file, args, timeoutMs) => (await execFileAsync2(file, args, { timeout: timeoutMs, maxBuffer: 1024 * 1024 })).stdout);
    try {
      smart = listsAutoSmart(await run("cursor-agent", ["--list-models"], CURSOR_LIST_TIMEOUT_MS));
    } catch {
      smart = false;
      source = "unavailable";
    }
    try {
      atomicWrite(cache, JSON.stringify({ at: now(), smart }));
    } catch {
    }
  }
  const models = ["auto", ...smart ? CURSOR_SMART_SETTINGS2.map((setting) => `auto-smart[optimize_for=${setting}]`) : []];
  return { ok: true, source, smart, models: models.map((model) => ({ model, value: `agent:cursor-agent/${model}` })) };
}
async function currentBranch(cwd) {
  try {
    return (await execFileAsync2("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd })).stdout.trim() || void 0;
  } catch {
    return void 0;
  }
}
async function planActivate(cwd, id) {
  const ctx = contextFor(cwd);
  const task = listTasks(ctx).find((item) => item.taskId === id);
  if (!task) return refuse(`No plan with id ${id}`);
  const name = displayName(task);
  if (isClosed(task)) return refuse(`${name} is closed. Its files stay on disk; /plan <request> starts a new one.`);
  const branch = await currentBranch(cwd);
  ctx.store.setActive(task.taskId, branch);
  const note = task.build?.branch && branch && task.build.branch !== branch ? `${name} is active. Its branch ${task.build.branch} is not checked out (you are on ${branch}); "shepherd task use ${name}" (or /shepherd:plans ${name}) switches to it.` : void 0;
  return { ...show(cwd), ok: true, ...note ? { note } : {} };
}
async function planClose(cwd, id, force = false) {
  const ctx = contextFor(cwd);
  const task = listTasks(ctx).find((item) => item.taskId === id);
  if (!task) return refuse(`No plan with id ${id}`);
  const name = displayName(task);
  if (isClosed(task)) return { ...show(cwd), ok: true, note: `${name} is already closed.` };
  const unbuilt = (task.plan?.tickets ?? []).filter((ticket) => task.ticketRuns?.[ticket.id]?.status !== "done").length;
  const unreviewed = !!task.build && !task.review?.passed;
  if ((unbuilt > 0 || unreviewed) && !force) {
    const what = [...unbuilt > 0 ? [`${unbuilt} ticket(s) not built`] : [], ...unreviewed ? ["a build that has not passed review"] : []].join(" and ");
    return refuse(`${name} has ${what}.`, { needsForce: true });
  }
  await closeTask(ctx, task.taskId, "closed by user");
  if (ctx.store.readActive() === task.taskId) {
    const next = unfinishedTasks(listTasks(ctx))[0];
    if (next) ctx.store.setActive(next.taskId);
    else ctx.store.clearActive();
  }
  return { ...show(cwd), ok: true };
}
async function planApprove(cwd, id) {
  const ctx = contextFor(cwd);
  const task = listTasks(ctx).find((item) => item.taskId === id);
  if (!task) return refuse(`No plan with id ${id}`);
  if (task.phase !== "AWAITING_PLAN_APPROVAL" || !task.plan) {
    return refuse(`${displayName(task)} has no draft waiting for approval.`);
  }
  const version = task.plan.version;
  if (task.approvedVersion === version) {
    return { ...show(cwd), ok: true, note: `Plan v${version} is already approved.` };
  }
  assertGraph(task.plan.groups);
  await freezeApproval(ctx, task);
  return { ...show(cwd), ok: true, note: `Approved plan v${version}.` };
}
async function buildPause(cwd, id) {
  const ctx = contextFor(cwd);
  const targetId = id ?? ctx.store.readActive();
  const task = targetId ? listTasks(ctx).find((item) => item.taskId === targetId) : void 0;
  if (!task) return refuse("No active plan to pause.");
  const name = displayName(task);
  if (ctx.store.liveBuildClaim(task.taskId)) {
    return refuse(`A build process is currently running for ${name}; wait for the current ticket or stop it first.`);
  }
  ctx.store.clearBuilding(task.taskId);
  if (task.phase === "IMPLEMENTING") {
    await ctx.store.update(task.taskId, "build paused", (current) => ({
      ...move(current, "PAUSED", iso(ctx), "paused by user"),
      ...current.build ? { build: { ...current.build, currentTicket: void 0, chunkStartedAt: void 0 } } : {}
    }));
    return { ...show(cwd), ok: true, note: `Paused build for ${name}.` };
  }
  return { ...show(cwd), ok: true, note: `Cleared build marker for ${name}.` };
}
async function agentModels(options = {}) {
  return await discoverAgentModels(options);
}
var USAGE = `Usage:
  shepherd-config show          --cwd <dir>
  shepherd-config set           --cwd <dir> --key <${SET_KEYS.join("|")}|agents.<name>.billing> --value <v> [--expect <sha256 of the user file>]
  shepherd-config local-add     --cwd <dir> --id <model id> --context-window <n> [--base-url <url>] [--expect <sha256>]
  shepherd-config local-remove  --cwd <dir> --id <model id> [--expect <sha256>]
  shepherd-config local-detect  --base-url <url> [--cwd <dir>]
  shepherd-config agent-models  [--agent <name>] [--refresh] [--cwd <dir>]
  shepherd-config cursor-models
  shepherd-config plan-activate --cwd <dir> --id <plan id>
  shepherd-config plan-approve  --cwd <dir> --id <plan id>
  shepherd-config plan-close    --cwd <dir> --id <plan id> [--force]
  shepherd-config build-pause   --cwd <dir> [--id <plan id>]

Prints one JSON document on stdout: { "ok": true, ... } or { "ok": false, "error": "..." }.
A refused request is reported inside it (exit 0); the exit status is nonzero only for a usage error.`;
function flag(args, name, allowDashValue = false) {
  const at = args.indexOf(name);
  if (at < 0) return void 0;
  const val = args[at + 1];
  if (val === void 0) return void 0;
  if (!allowDashValue && val.startsWith("--")) return void 0;
  return val;
}
function dirOf(cwd) {
  return path6.resolve(cwd.startsWith("~/") ? path6.join(homedir3(), cwd.slice(2)) : cwd);
}
function authFetch(cwd, baseUrl) {
  const local = effective(cwd).config.local;
  const key = local?.apiKeyEnv ? process.env[local.apiKeyEnv] : void 0;
  if (!local || !key) return void 0;
  try {
    if (new URL(local.baseUrl).origin !== new URL(baseUrl).origin) return void 0;
  } catch {
    return void 0;
  }
  return (input, init) => fetch(input, { ...init, headers: { ...init?.headers, authorization: `Bearer ${key}` } });
}
var COMMANDS = ["show", "set", "local-add", "local-remove", "local-detect", "agent-models", "cursor-models", "plan-activate", "plan-approve", "plan-close", "build-pause"];
async function main(argv, out = (t) => process.stdout.write(t), err = (t) => process.stderr.write(t)) {
  const [command, ...rest] = argv;
  const usage = (message) => {
    err(`shepherd-config: ${message}
${USAGE}
`);
    return 2;
  };
  const print = (result) => {
    out(`${JSON.stringify(result)}
`);
    return 0;
  };
  if (!command || !COMMANDS.includes(command)) return usage(command ? `unknown command "${command}"` : "no command");
  const cwdArg = flag(rest, "--cwd");
  if (command !== "local-detect" && command !== "cursor-models" && command !== "agent-models" && !cwdArg) return usage(`${command} needs --cwd <dir>`);
  const cwd = cwdArg ? dirOf(cwdArg) : "";
  const expect = flag(rest, "--expect");
  if (rest.includes("--expect") && expect === void 0) return usage("--expect needs a sha256");
  const id = flag(rest, "--id");
  try {
    switch (command) {
      case "show":
        return print(show(cwd));
      case "set": {
        const key = flag(rest, "--key");
        const value = flag(rest, "--value", true);
        if (!key) return usage("set needs --key");
        if (value === void 0) return usage("set needs --value");
        return print(setKey(cwd, key, value, expect));
      }
      case "local-add": {
        const window = flag(rest, "--context-window");
        if (!id) return usage("local-add needs --id");
        if (window === void 0) return usage("local-add needs --context-window");
        return print(localAdd(cwd, id, Number(window), expect, flag(rest, "--base-url")));
      }
      case "local-remove":
        if (!id) return usage("local-remove needs --id");
        return print(localRemove(cwd, id, expect));
      case "local-detect": {
        const baseUrl = flag(rest, "--base-url");
        if (!baseUrl) return usage("local-detect needs --base-url");
        const configured = cwd ? effective(cwd).config.local?.models : void 0;
        const fetchImpl = cwd ? authFetch(cwd, baseUrl) : void 0;
        return print(await localDetect(baseUrl, { ...configured ? { configured } : {}, ...fetchImpl ? { fetchImpl } : {} }));
      }
      case "agent-models": {
        const agent = flag(rest, "--agent");
        const refresh = rest.includes("--refresh");
        const pricing = cwd ? effective(cwd).config.pricing : void 0;
        return print(await agentModels({ ...agent ? { agent } : {}, refresh, ...pricing ? { pricing } : {} }));
      }
      case "cursor-models":
        return print(await cursorModels());
      case "plan-activate":
      case "plan-approve":
      case "plan-close":
        if (!id) return usage(`${command} needs --id`);
        return print(
          command === "plan-activate" ? await planActivate(cwd, id) : command === "plan-approve" ? await planApprove(cwd, id) : await planClose(cwd, id, rest.includes("--force"))
        );
      case "build-pause":
        return print(await buildPause(cwd, id));
    }
  } catch (error) {
    return print(refuse(messageOf2(error)));
  }
  return 0;
}

// src/cli/shepherd-config-main.ts
var savedPath = (file) => {
  try {
    const saved = JSON.parse(readFileSync6(file, "utf8")).path;
    if (typeof saved === "string" && saved && !saved.includes("\n")) return saved;
  } catch {
  }
  return void 0;
};
var dir = path7.dirname(fileURLToPath(import.meta.url));
for (const file of [path7.join(dir, "install.json"), path7.join(dir, "..", "panel-cli.json")]) {
  const saved = savedPath(file);
  if (!saved) continue;
  const cur = (process.env.PATH ?? "").split(path7.delimiter).filter(Boolean);
  const merged = [.../* @__PURE__ */ new Set([...cur, ...saved.split(path7.delimiter).filter(Boolean)])];
  if (merged.length > 0) process.env.PATH = merged.join(path7.delimiter);
}
process.stdout.on("error", (error) => process.exit(error.code === "EPIPE" ? 0 : 1));
process.exitCode = await main(process.argv.slice(2));
