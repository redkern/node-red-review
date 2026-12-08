"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // node_modules/diff/libcjs/diff/base.js
  var require_base = __commonJS({
    "node_modules/diff/libcjs/diff/base.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var Diff = class {
        diff(oldStr, newStr, options = {}) {
          let callback;
          if (typeof options === "function") {
            callback = options;
            options = {};
          } else if ("callback" in options) {
            callback = options.callback;
          }
          const oldString = this.castInput(oldStr, options);
          const newString = this.castInput(newStr, options);
          const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
          const newTokens = this.removeEmpty(this.tokenize(newString, options));
          return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
        }
        diffWithOptionsObj(oldTokens, newTokens, options, callback) {
          var _a;
          const done = (value) => {
            value = this.postProcess(value, options);
            if (callback) {
              setTimeout(function() {
                callback(value);
              }, 0);
              return void 0;
            } else {
              return value;
            }
          };
          const newLen = newTokens.length, oldLen = oldTokens.length;
          let editLength = 1;
          let maxEditLength = newLen + oldLen;
          if (options.maxEditLength != null) {
            maxEditLength = Math.min(maxEditLength, options.maxEditLength);
          }
          const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : Infinity;
          const abortAfterTimestamp = Date.now() + maxExecutionTime;
          const bestPath = [{ oldPos: -1, lastComponent: void 0 }];
          let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
          if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
            return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
          }
          let minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
          const execEditLength = () => {
            for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
              let basePath;
              const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
              if (removePath) {
                bestPath[diagonalPath - 1] = void 0;
              }
              let canAdd = false;
              if (addPath) {
                const addPathNewPos = addPath.oldPos - diagonalPath;
                canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
              }
              const canRemove = removePath && removePath.oldPos + 1 < oldLen;
              if (!canAdd && !canRemove) {
                bestPath[diagonalPath] = void 0;
                continue;
              }
              if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) {
                basePath = this.addToPath(addPath, true, false, 0, options);
              } else {
                basePath = this.addToPath(removePath, false, true, 1, options);
              }
              newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
              if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
                return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
              } else {
                bestPath[diagonalPath] = basePath;
                if (basePath.oldPos + 1 >= oldLen) {
                  maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
                }
                if (newPos + 1 >= newLen) {
                  minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
                }
              }
            }
            editLength++;
          };
          if (callback) {
            (function exec() {
              setTimeout(function() {
                if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) {
                  return callback(void 0);
                }
                if (!execEditLength()) {
                  exec();
                }
              }, 0);
            })();
          } else {
            while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
              const ret = execEditLength();
              if (ret) {
                return ret;
              }
            }
          }
        }
        addToPath(path, added, removed, oldPosInc, options) {
          const last = path.lastComponent;
          if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) {
            return {
              oldPos: path.oldPos + oldPosInc,
              lastComponent: { count: last.count + 1, added, removed, previousComponent: last.previousComponent }
            };
          } else {
            return {
              oldPos: path.oldPos + oldPosInc,
              lastComponent: { count: 1, added, removed, previousComponent: last }
            };
          }
        }
        extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
          const newLen = newTokens.length, oldLen = oldTokens.length;
          let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
          while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
            newPos++;
            oldPos++;
            commonCount++;
            if (options.oneChangePerToken) {
              basePath.lastComponent = { count: 1, previousComponent: basePath.lastComponent, added: false, removed: false };
            }
          }
          if (commonCount && !options.oneChangePerToken) {
            basePath.lastComponent = { count: commonCount, previousComponent: basePath.lastComponent, added: false, removed: false };
          }
          basePath.oldPos = oldPos;
          return newPos;
        }
        equals(left, right, options) {
          if (options.comparator) {
            return options.comparator(left, right);
          } else {
            return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
          }
        }
        removeEmpty(array) {
          const ret = [];
          for (let i = 0; i < array.length; i++) {
            if (array[i]) {
              ret.push(array[i]);
            }
          }
          return ret;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        castInput(value, options) {
          return value;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        tokenize(value, options) {
          return Array.from(value);
        }
        join(chars) {
          return chars.join("");
        }
        postProcess(changeObjects, options) {
          return changeObjects;
        }
        get useLongestToken() {
          return false;
        }
        buildValues(lastComponent, newTokens, oldTokens) {
          const components = [];
          let nextComponent;
          while (lastComponent) {
            components.push(lastComponent);
            nextComponent = lastComponent.previousComponent;
            delete lastComponent.previousComponent;
            lastComponent = nextComponent;
          }
          components.reverse();
          const componentLen = components.length;
          let componentPos = 0, newPos = 0, oldPos = 0;
          for (; componentPos < componentLen; componentPos++) {
            const component = components[componentPos];
            if (!component.removed) {
              if (!component.added && this.useLongestToken) {
                let value = newTokens.slice(newPos, newPos + component.count);
                value = value.map(function(value2, i) {
                  const oldValue = oldTokens[oldPos + i];
                  return oldValue.length > value2.length ? oldValue : value2;
                });
                component.value = this.join(value);
              } else {
                component.value = this.join(newTokens.slice(newPos, newPos + component.count));
              }
              newPos += component.count;
              if (!component.added) {
                oldPos += component.count;
              }
            } else {
              component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
              oldPos += component.count;
            }
          }
          return components;
        }
      };
      exports.default = Diff;
    }
  });

  // node_modules/diff/libcjs/diff/character.js
  var require_character = __commonJS({
    "node_modules/diff/libcjs/diff/character.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.characterDiff = void 0;
      exports.diffChars = diffChars;
      var base_js_1 = __importDefault(require_base());
      var CharacterDiff = class extends base_js_1.default {
      };
      exports.characterDiff = new CharacterDiff();
      function diffChars(oldStr, newStr, options) {
        return exports.characterDiff.diff(oldStr, newStr, options);
      }
    }
  });

  // node_modules/diff/libcjs/util/string.js
  var require_string = __commonJS({
    "node_modules/diff/libcjs/util/string.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.longestCommonPrefix = longestCommonPrefix;
      exports.longestCommonSuffix = longestCommonSuffix;
      exports.replacePrefix = replacePrefix;
      exports.replaceSuffix = replaceSuffix;
      exports.removePrefix = removePrefix;
      exports.removeSuffix = removeSuffix;
      exports.maximumOverlap = maximumOverlap;
      exports.hasOnlyWinLineEndings = hasOnlyWinLineEndings;
      exports.hasOnlyUnixLineEndings = hasOnlyUnixLineEndings;
      exports.segment = segment;
      exports.trailingWs = trailingWs;
      exports.leadingWs = leadingWs;
      exports.leadingAndTrailingWs = leadingAndTrailingWs;
      function longestCommonPrefix(str1, str2) {
        let i;
        for (i = 0; i < str1.length && i < str2.length; i++) {
          if (str1[i] != str2[i]) {
            return str1.slice(0, i);
          }
        }
        return str1.slice(0, i);
      }
      function longestCommonSuffix(str1, str2) {
        let i;
        if (!str1 || !str2 || str1[str1.length - 1] != str2[str2.length - 1]) {
          return "";
        }
        for (i = 0; i < str1.length && i < str2.length; i++) {
          if (str1[str1.length - (i + 1)] != str2[str2.length - (i + 1)]) {
            return str1.slice(-i);
          }
        }
        return str1.slice(-i);
      }
      function replacePrefix(string, oldPrefix, newPrefix) {
        if (string.slice(0, oldPrefix.length) != oldPrefix) {
          throw Error(`string ${JSON.stringify(string)} doesn't start with prefix ${JSON.stringify(oldPrefix)}; this is a bug`);
        }
        return newPrefix + string.slice(oldPrefix.length);
      }
      function replaceSuffix(string, oldSuffix, newSuffix) {
        if (!oldSuffix) {
          return string + newSuffix;
        }
        if (string.slice(-oldSuffix.length) != oldSuffix) {
          throw Error(`string ${JSON.stringify(string)} doesn't end with suffix ${JSON.stringify(oldSuffix)}; this is a bug`);
        }
        return string.slice(0, -oldSuffix.length) + newSuffix;
      }
      function removePrefix(string, oldPrefix) {
        return replacePrefix(string, oldPrefix, "");
      }
      function removeSuffix(string, oldSuffix) {
        return replaceSuffix(string, oldSuffix, "");
      }
      function maximumOverlap(string1, string2) {
        return string2.slice(0, overlapCount(string1, string2));
      }
      function overlapCount(a, b) {
        let startA = 0;
        if (a.length > b.length) {
          startA = a.length - b.length;
        }
        let endB = b.length;
        if (a.length < b.length) {
          endB = a.length;
        }
        const map = Array(endB);
        let k = 0;
        map[0] = 0;
        for (let j = 1; j < endB; j++) {
          if (b[j] == b[k]) {
            map[j] = map[k];
          } else {
            map[j] = k;
          }
          while (k > 0 && b[j] != b[k]) {
            k = map[k];
          }
          if (b[j] == b[k]) {
            k++;
          }
        }
        k = 0;
        for (let i = startA; i < a.length; i++) {
          while (k > 0 && a[i] != b[k]) {
            k = map[k];
          }
          if (a[i] == b[k]) {
            k++;
          }
        }
        return k;
      }
      function hasOnlyWinLineEndings(string) {
        return string.includes("\r\n") && !string.startsWith("\n") && !string.match(/[^\r]\n/);
      }
      function hasOnlyUnixLineEndings(string) {
        return !string.includes("\r\n") && string.includes("\n");
      }
      function segment(string, segmenter) {
        const parts = [];
        for (const segmentObj of Array.from(segmenter.segment(string))) {
          const segment2 = segmentObj.segment;
          if (parts.length && /\s/.test(parts[parts.length - 1]) && /\s/.test(segment2)) {
            parts[parts.length - 1] += segment2;
          } else {
            parts.push(segment2);
          }
        }
        return parts;
      }
      function trailingWs(string, segmenter) {
        if (segmenter) {
          return leadingAndTrailingWs(string, segmenter)[1];
        }
        let i;
        for (i = string.length - 1; i >= 0; i--) {
          if (!string[i].match(/\s/)) {
            break;
          }
        }
        return string.substring(i + 1);
      }
      function leadingWs(string, segmenter) {
        if (segmenter) {
          return leadingAndTrailingWs(string, segmenter)[0];
        }
        const match = string.match(/^\s*/);
        return match ? match[0] : "";
      }
      function leadingAndTrailingWs(string, segmenter) {
        if (!segmenter) {
          return [leadingWs(string), trailingWs(string)];
        }
        if (segmenter.resolvedOptions().granularity != "word") {
          throw new Error('The segmenter passed must have a granularity of "word"');
        }
        const segments = segment(string, segmenter);
        const firstSeg = segments[0];
        const lastSeg = segments[segments.length - 1];
        const head = /\s/.test(firstSeg) ? firstSeg : "";
        const tail = /\s/.test(lastSeg) ? lastSeg : "";
        return [head, tail];
      }
    }
  });

  // node_modules/diff/libcjs/diff/word.js
  var require_word = __commonJS({
    "node_modules/diff/libcjs/diff/word.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.wordsWithSpaceDiff = exports.wordDiff = void 0;
      exports.diffWords = diffWords;
      exports.diffWordsWithSpace = diffWordsWithSpace;
      var base_js_1 = __importDefault(require_base());
      var string_js_1 = require_string();
      var extendedWordChars = "a-zA-Z0-9_\\u{AD}\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2C6}\\u{2C8}-\\u{2D7}\\u{2DE}-\\u{2FF}\\u{1E00}-\\u{1EFF}";
      var tokenizeIncludingWhitespace = new RegExp(`[${extendedWordChars}]+|\\s+|[^${extendedWordChars}]`, "ug");
      var WordDiff = class extends base_js_1.default {
        equals(left, right, options) {
          if (options.ignoreCase) {
            left = left.toLowerCase();
            right = right.toLowerCase();
          }
          return left.trim() === right.trim();
        }
        tokenize(value, options = {}) {
          let parts;
          if (options.intlSegmenter) {
            const segmenter = options.intlSegmenter;
            if (segmenter.resolvedOptions().granularity != "word") {
              throw new Error('The segmenter passed must have a granularity of "word"');
            }
            parts = (0, string_js_1.segment)(value, segmenter);
          } else {
            parts = value.match(tokenizeIncludingWhitespace) || [];
          }
          const tokens = [];
          let prevPart = null;
          parts.forEach((part) => {
            if (/\s/.test(part)) {
              if (prevPart == null) {
                tokens.push(part);
              } else {
                tokens.push(tokens.pop() + part);
              }
            } else if (prevPart != null && /\s/.test(prevPart)) {
              if (tokens[tokens.length - 1] == prevPart) {
                tokens.push(tokens.pop() + part);
              } else {
                tokens.push(prevPart + part);
              }
            } else {
              tokens.push(part);
            }
            prevPart = part;
          });
          return tokens;
        }
        join(tokens) {
          return tokens.map((token, i) => {
            if (i == 0) {
              return token;
            } else {
              return token.replace(/^\s+/, "");
            }
          }).join("");
        }
        postProcess(changes, options) {
          if (!changes || options.oneChangePerToken) {
            return changes;
          }
          let lastKeep = null;
          let insertion = null;
          let deletion = null;
          changes.forEach((change) => {
            if (change.added) {
              insertion = change;
            } else if (change.removed) {
              deletion = change;
            } else {
              if (insertion || deletion) {
                dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, change, options.intlSegmenter);
              }
              lastKeep = change;
              insertion = null;
              deletion = null;
            }
          });
          if (insertion || deletion) {
            dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, null, options.intlSegmenter);
          }
          return changes;
        }
      };
      exports.wordDiff = new WordDiff();
      function diffWords(oldStr, newStr, options) {
        if ((options === null || options === void 0 ? void 0 : options.ignoreWhitespace) != null && !options.ignoreWhitespace) {
          return diffWordsWithSpace(oldStr, newStr, options);
        }
        return exports.wordDiff.diff(oldStr, newStr, options);
      }
      function dedupeWhitespaceInChangeObjects(startKeep, deletion, insertion, endKeep, segmenter) {
        if (deletion && insertion) {
          const [oldWsPrefix, oldWsSuffix] = (0, string_js_1.leadingAndTrailingWs)(deletion.value, segmenter);
          const [newWsPrefix, newWsSuffix] = (0, string_js_1.leadingAndTrailingWs)(insertion.value, segmenter);
          if (startKeep) {
            const commonWsPrefix = (0, string_js_1.longestCommonPrefix)(oldWsPrefix, newWsPrefix);
            startKeep.value = (0, string_js_1.replaceSuffix)(startKeep.value, newWsPrefix, commonWsPrefix);
            deletion.value = (0, string_js_1.removePrefix)(deletion.value, commonWsPrefix);
            insertion.value = (0, string_js_1.removePrefix)(insertion.value, commonWsPrefix);
          }
          if (endKeep) {
            const commonWsSuffix = (0, string_js_1.longestCommonSuffix)(oldWsSuffix, newWsSuffix);
            endKeep.value = (0, string_js_1.replacePrefix)(endKeep.value, newWsSuffix, commonWsSuffix);
            deletion.value = (0, string_js_1.removeSuffix)(deletion.value, commonWsSuffix);
            insertion.value = (0, string_js_1.removeSuffix)(insertion.value, commonWsSuffix);
          }
        } else if (insertion) {
          if (startKeep) {
            const ws = (0, string_js_1.leadingWs)(insertion.value, segmenter);
            insertion.value = insertion.value.substring(ws.length);
          }
          if (endKeep) {
            const ws = (0, string_js_1.leadingWs)(endKeep.value, segmenter);
            endKeep.value = endKeep.value.substring(ws.length);
          }
        } else if (startKeep && endKeep) {
          const newWsFull = (0, string_js_1.leadingWs)(endKeep.value, segmenter), [delWsStart, delWsEnd] = (0, string_js_1.leadingAndTrailingWs)(deletion.value, segmenter);
          const newWsStart = (0, string_js_1.longestCommonPrefix)(newWsFull, delWsStart);
          deletion.value = (0, string_js_1.removePrefix)(deletion.value, newWsStart);
          const newWsEnd = (0, string_js_1.longestCommonSuffix)((0, string_js_1.removePrefix)(newWsFull, newWsStart), delWsEnd);
          deletion.value = (0, string_js_1.removeSuffix)(deletion.value, newWsEnd);
          endKeep.value = (0, string_js_1.replacePrefix)(endKeep.value, newWsFull, newWsEnd);
          startKeep.value = (0, string_js_1.replaceSuffix)(startKeep.value, newWsFull, newWsFull.slice(0, newWsFull.length - newWsEnd.length));
        } else if (endKeep) {
          const endKeepWsPrefix = (0, string_js_1.leadingWs)(endKeep.value, segmenter);
          const deletionWsSuffix = (0, string_js_1.trailingWs)(deletion.value, segmenter);
          const overlap = (0, string_js_1.maximumOverlap)(deletionWsSuffix, endKeepWsPrefix);
          deletion.value = (0, string_js_1.removeSuffix)(deletion.value, overlap);
        } else if (startKeep) {
          const startKeepWsSuffix = (0, string_js_1.trailingWs)(startKeep.value, segmenter);
          const deletionWsPrefix = (0, string_js_1.leadingWs)(deletion.value, segmenter);
          const overlap = (0, string_js_1.maximumOverlap)(startKeepWsSuffix, deletionWsPrefix);
          deletion.value = (0, string_js_1.removePrefix)(deletion.value, overlap);
        }
      }
      var WordsWithSpaceDiff = class extends base_js_1.default {
        tokenize(value) {
          const regex = new RegExp(`(\\r?\\n)|[${extendedWordChars}]+|[^\\S\\n\\r]+|[^${extendedWordChars}]`, "ug");
          return value.match(regex) || [];
        }
      };
      exports.wordsWithSpaceDiff = new WordsWithSpaceDiff();
      function diffWordsWithSpace(oldStr, newStr, options) {
        return exports.wordsWithSpaceDiff.diff(oldStr, newStr, options);
      }
    }
  });

  // node_modules/diff/libcjs/util/params.js
  var require_params = __commonJS({
    "node_modules/diff/libcjs/util/params.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.generateOptions = generateOptions;
      function generateOptions(options, defaults) {
        if (typeof options === "function") {
          defaults.callback = options;
        } else if (options) {
          for (const name in options) {
            if (Object.prototype.hasOwnProperty.call(options, name)) {
              defaults[name] = options[name];
            }
          }
        }
        return defaults;
      }
    }
  });

  // node_modules/diff/libcjs/diff/line.js
  var require_line = __commonJS({
    "node_modules/diff/libcjs/diff/line.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.lineDiff = void 0;
      exports.diffLines = diffLines;
      exports.diffTrimmedLines = diffTrimmedLines;
      exports.tokenize = tokenize;
      var base_js_1 = __importDefault(require_base());
      var params_js_1 = require_params();
      var LineDiff = class extends base_js_1.default {
        constructor() {
          super(...arguments);
          this.tokenize = tokenize;
        }
        equals(left, right, options) {
          if (options.ignoreWhitespace) {
            if (!options.newlineIsToken || !left.includes("\n")) {
              left = left.trim();
            }
            if (!options.newlineIsToken || !right.includes("\n")) {
              right = right.trim();
            }
          } else if (options.ignoreNewlineAtEof && !options.newlineIsToken) {
            if (left.endsWith("\n")) {
              left = left.slice(0, -1);
            }
            if (right.endsWith("\n")) {
              right = right.slice(0, -1);
            }
          }
          return super.equals(left, right, options);
        }
      };
      exports.lineDiff = new LineDiff();
      function diffLines(oldStr, newStr, options) {
        return exports.lineDiff.diff(oldStr, newStr, options);
      }
      function diffTrimmedLines(oldStr, newStr, options) {
        options = (0, params_js_1.generateOptions)(options, { ignoreWhitespace: true });
        return exports.lineDiff.diff(oldStr, newStr, options);
      }
      function tokenize(value, options) {
        if (options.stripTrailingCr) {
          value = value.replace(/\r\n/g, "\n");
        }
        const retLines = [], linesAndNewlines = value.split(/(\n|\r\n)/);
        if (!linesAndNewlines[linesAndNewlines.length - 1]) {
          linesAndNewlines.pop();
        }
        for (let i = 0; i < linesAndNewlines.length; i++) {
          const line = linesAndNewlines[i];
          if (i % 2 && !options.newlineIsToken) {
            retLines[retLines.length - 1] += line;
          } else {
            retLines.push(line);
          }
        }
        return retLines;
      }
    }
  });

  // node_modules/diff/libcjs/diff/sentence.js
  var require_sentence = __commonJS({
    "node_modules/diff/libcjs/diff/sentence.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.sentenceDiff = void 0;
      exports.diffSentences = diffSentences;
      var base_js_1 = __importDefault(require_base());
      function isSentenceEndPunct(char) {
        return char == "." || char == "!" || char == "?";
      }
      var SentenceDiff = class extends base_js_1.default {
        tokenize(value) {
          var _a;
          const result = [];
          let tokenStartI = 0;
          for (let i = 0; i < value.length; i++) {
            if (i == value.length - 1) {
              result.push(value.slice(tokenStartI));
              break;
            }
            if (isSentenceEndPunct(value[i]) && value[i + 1].match(/\s/)) {
              result.push(value.slice(tokenStartI, i + 1));
              i = tokenStartI = i + 1;
              while ((_a = value[i + 1]) === null || _a === void 0 ? void 0 : _a.match(/\s/)) {
                i++;
              }
              result.push(value.slice(tokenStartI, i + 1));
              tokenStartI = i + 1;
            }
          }
          return result;
        }
      };
      exports.sentenceDiff = new SentenceDiff();
      function diffSentences(oldStr, newStr, options) {
        return exports.sentenceDiff.diff(oldStr, newStr, options);
      }
    }
  });

  // node_modules/diff/libcjs/diff/css.js
  var require_css = __commonJS({
    "node_modules/diff/libcjs/diff/css.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.cssDiff = void 0;
      exports.diffCss = diffCss;
      var base_js_1 = __importDefault(require_base());
      var CssDiff = class extends base_js_1.default {
        tokenize(value) {
          return value.split(/([{}:;,]|\s+)/);
        }
      };
      exports.cssDiff = new CssDiff();
      function diffCss(oldStr, newStr, options) {
        return exports.cssDiff.diff(oldStr, newStr, options);
      }
    }
  });

  // node_modules/diff/libcjs/diff/json.js
  var require_json = __commonJS({
    "node_modules/diff/libcjs/diff/json.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.jsonDiff = void 0;
      exports.diffJson = diffJson;
      exports.canonicalize = canonicalize;
      var base_js_1 = __importDefault(require_base());
      var line_js_1 = require_line();
      var JsonDiff = class extends base_js_1.default {
        constructor() {
          super(...arguments);
          this.tokenize = line_js_1.tokenize;
        }
        get useLongestToken() {
          return true;
        }
        castInput(value, options) {
          const { undefinedReplacement, stringifyReplacer = (k, v) => typeof v === "undefined" ? undefinedReplacement : v } = options;
          return typeof value === "string" ? value : JSON.stringify(canonicalize(value, null, null, stringifyReplacer), null, "  ");
        }
        equals(left, right, options) {
          return super.equals(left.replace(/,([\r\n])/g, "$1"), right.replace(/,([\r\n])/g, "$1"), options);
        }
      };
      exports.jsonDiff = new JsonDiff();
      function diffJson(oldStr, newStr, options) {
        return exports.jsonDiff.diff(oldStr, newStr, options);
      }
      function canonicalize(obj, stack, replacementStack, replacer, key) {
        stack = stack || [];
        replacementStack = replacementStack || [];
        if (replacer) {
          obj = replacer(key === void 0 ? "" : key, obj);
        }
        let i;
        for (i = 0; i < stack.length; i += 1) {
          if (stack[i] === obj) {
            return replacementStack[i];
          }
        }
        let canonicalizedObj;
        if ("[object Array]" === Object.prototype.toString.call(obj)) {
          stack.push(obj);
          canonicalizedObj = new Array(obj.length);
          replacementStack.push(canonicalizedObj);
          for (i = 0; i < obj.length; i += 1) {
            canonicalizedObj[i] = canonicalize(obj[i], stack, replacementStack, replacer, String(i));
          }
          stack.pop();
          replacementStack.pop();
          return canonicalizedObj;
        }
        if (obj && obj.toJSON) {
          obj = obj.toJSON();
        }
        if (typeof obj === "object" && obj !== null) {
          stack.push(obj);
          canonicalizedObj = {};
          replacementStack.push(canonicalizedObj);
          const sortedKeys = [];
          let key2;
          for (key2 in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key2)) {
              sortedKeys.push(key2);
            }
          }
          sortedKeys.sort();
          for (i = 0; i < sortedKeys.length; i += 1) {
            key2 = sortedKeys[i];
            canonicalizedObj[key2] = canonicalize(obj[key2], stack, replacementStack, replacer, key2);
          }
          stack.pop();
          replacementStack.pop();
        } else {
          canonicalizedObj = obj;
        }
        return canonicalizedObj;
      }
    }
  });

  // node_modules/diff/libcjs/diff/array.js
  var require_array = __commonJS({
    "node_modules/diff/libcjs/diff/array.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.arrayDiff = void 0;
      exports.diffArrays = diffArrays;
      var base_js_1 = __importDefault(require_base());
      var ArrayDiff = class extends base_js_1.default {
        tokenize(value) {
          return value.slice();
        }
        join(value) {
          return value;
        }
        removeEmpty(value) {
          return value;
        }
      };
      exports.arrayDiff = new ArrayDiff();
      function diffArrays(oldArr, newArr, options) {
        return exports.arrayDiff.diff(oldArr, newArr, options);
      }
    }
  });

  // node_modules/diff/libcjs/patch/line-endings.js
  var require_line_endings = __commonJS({
    "node_modules/diff/libcjs/patch/line-endings.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.unixToWin = unixToWin;
      exports.winToUnix = winToUnix;
      exports.isUnix = isUnix;
      exports.isWin = isWin;
      function unixToWin(patch) {
        if (Array.isArray(patch)) {
          return patch.map((p) => unixToWin(p));
        }
        return Object.assign(Object.assign({}, patch), { hunks: patch.hunks.map((hunk) => Object.assign(Object.assign({}, hunk), { lines: hunk.lines.map((line, i) => {
          var _a;
          return line.startsWith("\\") || line.endsWith("\r") || ((_a = hunk.lines[i + 1]) === null || _a === void 0 ? void 0 : _a.startsWith("\\")) ? line : line + "\r";
        }) })) });
      }
      function winToUnix(patch) {
        if (Array.isArray(patch)) {
          return patch.map((p) => winToUnix(p));
        }
        return Object.assign(Object.assign({}, patch), { hunks: patch.hunks.map((hunk) => Object.assign(Object.assign({}, hunk), { lines: hunk.lines.map((line) => line.endsWith("\r") ? line.substring(0, line.length - 1) : line) })) });
      }
      function isUnix(patch) {
        if (!Array.isArray(patch)) {
          patch = [patch];
        }
        return !patch.some((index) => index.hunks.some((hunk) => hunk.lines.some((line) => !line.startsWith("\\") && line.endsWith("\r"))));
      }
      function isWin(patch) {
        if (!Array.isArray(patch)) {
          patch = [patch];
        }
        return patch.some((index) => index.hunks.some((hunk) => hunk.lines.some((line) => line.endsWith("\r")))) && patch.every((index) => index.hunks.every((hunk) => hunk.lines.every((line, i) => {
          var _a;
          return line.startsWith("\\") || line.endsWith("\r") || ((_a = hunk.lines[i + 1]) === null || _a === void 0 ? void 0 : _a.startsWith("\\"));
        })));
      }
    }
  });

  // node_modules/diff/libcjs/patch/parse.js
  var require_parse = __commonJS({
    "node_modules/diff/libcjs/patch/parse.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.parsePatch = parsePatch;
      function parsePatch(uniDiff) {
        const diffstr = uniDiff.split(/\n/), list = [];
        let i = 0;
        function isGitDiffHeader(line) {
          return /^diff --git /.test(line);
        }
        function isDiffHeader(line) {
          return isGitDiffHeader(line) || /^Index:\s/.test(line) || /^diff(?: -r \w+)+\s/.test(line);
        }
        function isFileHeader(line) {
          return /^(---|\+\+\+)\s/.test(line);
        }
        function isHunkHeader(line) {
          return /^@@\s/.test(line);
        }
        function parseIndex() {
          var _a;
          const index = {};
          index.hunks = [];
          list.push(index);
          let seenDiffHeader = false;
          while (i < diffstr.length) {
            const line = diffstr[i];
            if (isFileHeader(line) || isHunkHeader(line)) {
              break;
            }
            if (isGitDiffHeader(line)) {
              if (seenDiffHeader) {
                return;
              }
              seenDiffHeader = true;
              index.isGit = true;
              const paths = parseGitDiffHeader(line);
              if (paths) {
                index.oldFileName = paths.oldFileName;
                index.newFileName = paths.newFileName;
              }
              i++;
              while (i < diffstr.length) {
                const extLine = diffstr[i];
                if (isFileHeader(extLine) || isHunkHeader(extLine) || isDiffHeader(extLine)) {
                  break;
                }
                const renameFromMatch = /^rename from (.*)/.exec(extLine);
                if (renameFromMatch) {
                  index.oldFileName = "a/" + unquoteIfQuoted(renameFromMatch[1]);
                  index.isRename = true;
                }
                const renameToMatch = /^rename to (.*)/.exec(extLine);
                if (renameToMatch) {
                  index.newFileName = "b/" + unquoteIfQuoted(renameToMatch[1]);
                  index.isRename = true;
                }
                const copyFromMatch = /^copy from (.*)/.exec(extLine);
                if (copyFromMatch) {
                  index.oldFileName = "a/" + unquoteIfQuoted(copyFromMatch[1]);
                  index.isCopy = true;
                }
                const copyToMatch = /^copy to (.*)/.exec(extLine);
                if (copyToMatch) {
                  index.newFileName = "b/" + unquoteIfQuoted(copyToMatch[1]);
                  index.isCopy = true;
                }
                const newFileModeMatch = /^new file mode (\d+)/.exec(extLine);
                if (newFileModeMatch) {
                  index.isCreate = true;
                  index.newMode = newFileModeMatch[1];
                }
                const deletedFileModeMatch = /^deleted file mode (\d+)/.exec(extLine);
                if (deletedFileModeMatch) {
                  index.isDelete = true;
                  index.oldMode = deletedFileModeMatch[1];
                }
                const oldModeMatch = /^old mode (\d+)/.exec(extLine);
                if (oldModeMatch) {
                  index.oldMode = oldModeMatch[1];
                }
                const newModeMatch = /^new mode (\d+)/.exec(extLine);
                if (newModeMatch) {
                  index.newMode = newModeMatch[1];
                }
                if (/^Binary files /.test(extLine)) {
                  index.isBinary = true;
                }
                i++;
              }
              continue;
            } else if (isDiffHeader(line)) {
              if (seenDiffHeader) {
                return;
              }
              seenDiffHeader = true;
              const headerMatch = /^(?:Index:|diff(?: -r \w+)+)\s+/.exec(line);
              if (headerMatch) {
                index.index = line.substring(headerMatch[0].length).trim();
              }
            }
            i++;
          }
          parseFileHeader(index);
          parseFileHeader(index);
          if (index.oldFileName === void 0 !== (index.newFileName === void 0)) {
            throw new Error("Missing " + (index.oldFileName !== void 0 ? '"+++ ..."' : '"--- ..."') + " file header for " + ((_a = index.oldFileName) !== null && _a !== void 0 ? _a : index.newFileName));
          }
          while (i < diffstr.length) {
            const line = diffstr[i];
            if (isDiffHeader(line) || isFileHeader(line) || /^===================================================================/.test(line)) {
              break;
            } else if (isHunkHeader(line)) {
              index.hunks.push(parseHunk());
            } else {
              i++;
            }
          }
        }
        function parseGitDiffHeader(line) {
          const rest = line.substring("diff --git ".length);
          if (rest.startsWith('"')) {
            const oldPath = parseQuotedFileName(rest);
            if (oldPath === null) {
              return null;
            }
            const afterOld = rest.substring(oldPath.rawLength + 1);
            let newFileName;
            if (afterOld.startsWith('"')) {
              const newPath = parseQuotedFileName(afterOld);
              if (newPath === null) {
                return null;
              }
              newFileName = newPath.fileName;
            } else {
              newFileName = afterOld;
            }
            return {
              oldFileName: oldPath.fileName,
              newFileName
            };
          }
          const quoteIdx = rest.indexOf('"');
          if (quoteIdx > 0) {
            const oldFileName = rest.substring(0, quoteIdx - 1);
            const newPath = parseQuotedFileName(rest.substring(quoteIdx));
            if (newPath === null) {
              return null;
            }
            return {
              oldFileName,
              newFileName: newPath.fileName
            };
          }
          if (rest.startsWith("a/")) {
            const splits = [];
            let idx = 0;
            while (true) {
              idx = rest.indexOf(" b/", idx + 1);
              if (idx === -1) {
                break;
              }
              splits.push(idx);
            }
            if (splits.length > 0) {
              const mid = splits[Math.floor(splits.length / 2)];
              return {
                oldFileName: rest.substring(0, mid),
                newFileName: rest.substring(mid + 1)
              };
            }
          }
          return null;
        }
        function unquoteIfQuoted(s) {
          if (s.startsWith('"')) {
            const parsed = parseQuotedFileName(s);
            if (parsed) {
              return parsed.fileName;
            }
          }
          return s;
        }
        function parseQuotedFileName(s) {
          if (!s.startsWith('"')) {
            return null;
          }
          let result = "";
          let j = 1;
          while (j < s.length) {
            if (s[j] === '"') {
              return { fileName: result, rawLength: j + 1 };
            }
            if (s[j] === "\\" && j + 1 < s.length) {
              j++;
              switch (s[j]) {
                case "a":
                  result += "\x07";
                  break;
                case "b":
                  result += "\b";
                  break;
                case "f":
                  result += "\f";
                  break;
                case "n":
                  result += "\n";
                  break;
                case "r":
                  result += "\r";
                  break;
                case "t":
                  result += "	";
                  break;
                case "v":
                  result += "\v";
                  break;
                case "\\":
                  result += "\\";
                  break;
                case '"':
                  result += '"';
                  break;
                case "0":
                case "1":
                case "2":
                case "3":
                case "4":
                case "5":
                case "6":
                case "7": {
                  if (j + 2 >= s.length || s[j + 1] < "0" || s[j + 1] > "7" || s[j + 2] < "0" || s[j + 2] > "7") {
                    return null;
                  }
                  const bytes = [parseInt(s.substring(j, j + 3), 8)];
                  j += 3;
                  while (s[j] === "\\" && s[j + 1] >= "0" && s[j + 1] <= "7") {
                    if (j + 3 >= s.length || s[j + 2] < "0" || s[j + 2] > "7" || s[j + 3] < "0" || s[j + 3] > "7") {
                      return null;
                    }
                    bytes.push(parseInt(s.substring(j + 1, j + 4), 8));
                    j += 4;
                  }
                  result += new TextDecoder("utf-8").decode(new Uint8Array(bytes));
                  continue;
                }
                // Note that in C, there are also three kinds of hex escape sequences:
                // - \xhh
                // - \uhhhh
                // - \Uhhhhhhhh
                // We do not bother to parse them here because, so far as we know,
                // they are never emitted by any tools that generate unified diff
                // format diffs, and so for now jsdiff does not consider them legal.
                default:
                  return null;
              }
            } else {
              result += s[j];
            }
            j++;
          }
          return null;
        }
        function parseFileHeader(index) {
          const fileHeaderMatch = /^(---|\+\+\+)\s+/.exec(diffstr[i]);
          if (fileHeaderMatch) {
            const prefix = fileHeaderMatch[1], data = diffstr[i].substring(3).trim().split("	", 2), header = (data[1] || "").trim();
            let fileName = data[0];
            if (fileName.startsWith('"')) {
              fileName = unquoteIfQuoted(fileName);
            } else {
              fileName = fileName.replace(/\\\\/g, "\\");
            }
            if (prefix === "---") {
              index.oldFileName = fileName;
              index.oldHeader = header;
            } else {
              index.newFileName = fileName;
              index.newHeader = header;
            }
            i++;
          }
        }
        function parseHunk() {
          var _a;
          const chunkHeaderIndex = i, chunkHeaderLine = diffstr[i++], chunkHeader = chunkHeaderLine.split(/@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
          const hunk = {
            oldStart: +chunkHeader[1],
            oldLines: typeof chunkHeader[2] === "undefined" ? 1 : +chunkHeader[2],
            newStart: +chunkHeader[3],
            newLines: typeof chunkHeader[4] === "undefined" ? 1 : +chunkHeader[4],
            lines: []
          };
          if (hunk.oldLines === 0) {
            hunk.oldStart += 1;
          }
          if (hunk.newLines === 0) {
            hunk.newStart += 1;
          }
          let addCount = 0, removeCount = 0;
          for (; i < diffstr.length && (removeCount < hunk.oldLines || addCount < hunk.newLines || ((_a = diffstr[i]) === null || _a === void 0 ? void 0 : _a.startsWith("\\"))); i++) {
            const operation = diffstr[i].length == 0 && i != diffstr.length - 1 ? " " : diffstr[i][0];
            if (operation === "+" || operation === "-" || operation === " " || operation === "\\") {
              hunk.lines.push(diffstr[i]);
              if (operation === "+") {
                addCount++;
              } else if (operation === "-") {
                removeCount++;
              } else if (operation === " ") {
                addCount++;
                removeCount++;
              }
            } else {
              throw new Error(`Hunk at line ${chunkHeaderIndex + 1} contained invalid line ${diffstr[i]}`);
            }
          }
          if (!addCount && hunk.newLines === 1) {
            hunk.newLines = 0;
          }
          if (!removeCount && hunk.oldLines === 1) {
            hunk.oldLines = 0;
          }
          if (addCount !== hunk.newLines) {
            throw new Error("Added line count did not match for hunk at line " + (chunkHeaderIndex + 1));
          }
          if (removeCount !== hunk.oldLines) {
            throw new Error("Removed line count did not match for hunk at line " + (chunkHeaderIndex + 1));
          }
          if (i < diffstr.length && diffstr[i] && /^[+ -]/.test(diffstr[i]) && !isFileHeader(diffstr[i])) {
            throw new Error("Hunk at line " + (chunkHeaderIndex + 1) + " has more lines than expected (expected " + hunk.oldLines + " old lines and " + hunk.newLines + " new lines)");
          }
          return hunk;
        }
        while (i < diffstr.length) {
          parseIndex();
        }
        return list;
      }
    }
  });

  // node_modules/diff/libcjs/util/distance-iterator.js
  var require_distance_iterator = __commonJS({
    "node_modules/diff/libcjs/util/distance-iterator.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = default_1;
      function default_1(start, minLine, maxLine) {
        let wantForward = true, backwardExhausted = false, forwardExhausted = false, localOffset = 1;
        return function iterator() {
          if (wantForward && !forwardExhausted) {
            if (backwardExhausted) {
              localOffset++;
            } else {
              wantForward = false;
            }
            if (start + localOffset <= maxLine) {
              return start + localOffset;
            }
            forwardExhausted = true;
          }
          if (!backwardExhausted) {
            if (!forwardExhausted) {
              wantForward = true;
            }
            if (minLine <= start - localOffset) {
              return start - localOffset++;
            }
            backwardExhausted = true;
            return iterator();
          }
          return void 0;
        };
      }
    }
  });

  // node_modules/diff/libcjs/patch/apply.js
  var require_apply = __commonJS({
    "node_modules/diff/libcjs/patch/apply.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.applyPatch = applyPatch;
      exports.applyPatches = applyPatches;
      var string_js_1 = require_string();
      var line_endings_js_1 = require_line_endings();
      var parse_js_1 = require_parse();
      var distance_iterator_js_1 = __importDefault(require_distance_iterator());
      function applyPatch(source, patch, options = {}) {
        let patches;
        if (typeof patch === "string") {
          patches = (0, parse_js_1.parsePatch)(patch);
        } else if (Array.isArray(patch)) {
          patches = patch;
        } else {
          patches = [patch];
        }
        if (patches.length > 1) {
          throw new Error("applyPatch only works with a single input.");
        }
        return applyStructuredPatch(source, patches[0], options);
      }
      function applyStructuredPatch(source, patch, options = {}) {
        if (options.autoConvertLineEndings || options.autoConvertLineEndings == null) {
          if ((0, string_js_1.hasOnlyWinLineEndings)(source) && (0, line_endings_js_1.isUnix)(patch)) {
            patch = (0, line_endings_js_1.unixToWin)(patch);
          } else if ((0, string_js_1.hasOnlyUnixLineEndings)(source) && (0, line_endings_js_1.isWin)(patch)) {
            patch = (0, line_endings_js_1.winToUnix)(patch);
          }
        }
        const lines = source.split("\n"), hunks = patch.hunks, compareLine = options.compareLine || ((lineNumber, line, operation, patchContent) => line === patchContent), fuzzFactor = options.fuzzFactor || 0;
        let minLine = 0;
        if (fuzzFactor < 0 || !Number.isInteger(fuzzFactor)) {
          throw new Error("fuzzFactor must be a non-negative integer");
        }
        if (!hunks.length) {
          return source;
        }
        let prevLine = "", removeEOFNL = false, addEOFNL = false;
        for (let i = 0; i < hunks[hunks.length - 1].lines.length; i++) {
          const line = hunks[hunks.length - 1].lines[i];
          if (line[0] == "\\") {
            if (prevLine[0] == "+") {
              removeEOFNL = true;
            } else if (prevLine[0] == "-") {
              addEOFNL = true;
            }
          }
          prevLine = line;
        }
        if (removeEOFNL) {
          if (addEOFNL) {
            if (!fuzzFactor && lines[lines.length - 1] == "") {
              return false;
            }
          } else if (lines[lines.length - 1] == "") {
            lines.pop();
          } else if (!fuzzFactor) {
            return false;
          }
        } else if (addEOFNL) {
          if (lines[lines.length - 1] != "") {
            lines.push("");
          } else if (!fuzzFactor) {
            return false;
          }
        }
        function applyHunk(hunkLines, toPos, maxErrors, hunkLinesI = 0, lastContextLineMatched = true, patchedLines = [], patchedLinesLength = 0) {
          let nConsecutiveOldContextLines = 0;
          let nextContextLineMustMatch = false;
          for (; hunkLinesI < hunkLines.length; hunkLinesI++) {
            const hunkLine = hunkLines[hunkLinesI], operation = hunkLine.length > 0 ? hunkLine[0] : " ", content = hunkLine.length > 0 ? hunkLine.substr(1) : hunkLine;
            if (operation === "-") {
              if (compareLine(toPos + 1, lines[toPos], operation, content)) {
                toPos++;
                nConsecutiveOldContextLines = 0;
              } else {
                if (!maxErrors || lines[toPos] == null) {
                  return null;
                }
                patchedLines[patchedLinesLength] = lines[toPos];
                return applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI, false, patchedLines, patchedLinesLength + 1);
              }
            }
            if (operation === "+") {
              if (!lastContextLineMatched) {
                return null;
              }
              patchedLines[patchedLinesLength] = content;
              patchedLinesLength++;
              nConsecutiveOldContextLines = 0;
              nextContextLineMustMatch = true;
            }
            if (operation === " ") {
              nConsecutiveOldContextLines++;
              patchedLines[patchedLinesLength] = lines[toPos];
              if (compareLine(toPos + 1, lines[toPos], operation, content)) {
                patchedLinesLength++;
                lastContextLineMatched = true;
                nextContextLineMustMatch = false;
                toPos++;
              } else {
                if (nextContextLineMustMatch || !maxErrors) {
                  return null;
                }
                return lines[toPos] && (applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI + 1, false, patchedLines, patchedLinesLength + 1) || applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI, false, patchedLines, patchedLinesLength + 1)) || applyHunk(hunkLines, toPos, maxErrors - 1, hunkLinesI + 1, false, patchedLines, patchedLinesLength);
              }
            }
          }
          patchedLinesLength -= nConsecutiveOldContextLines;
          toPos -= nConsecutiveOldContextLines;
          patchedLines.length = patchedLinesLength;
          return {
            patchedLines,
            oldLineLastI: toPos - 1
          };
        }
        const resultLines = [];
        let prevHunkOffset = 0;
        for (let i = 0; i < hunks.length; i++) {
          const hunk = hunks[i];
          let hunkResult;
          const maxLine = lines.length - hunk.oldLines + fuzzFactor;
          let toPos;
          for (let maxErrors = 0; maxErrors <= fuzzFactor; maxErrors++) {
            toPos = hunk.oldStart + prevHunkOffset - 1;
            const iterator = (0, distance_iterator_js_1.default)(toPos, minLine, maxLine);
            for (; toPos !== void 0; toPos = iterator()) {
              hunkResult = applyHunk(hunk.lines, toPos, maxErrors);
              if (hunkResult) {
                break;
              }
            }
            if (hunkResult) {
              break;
            }
          }
          if (!hunkResult) {
            return false;
          }
          for (let i2 = minLine; i2 < toPos; i2++) {
            resultLines.push(lines[i2]);
          }
          for (let i2 = 0; i2 < hunkResult.patchedLines.length; i2++) {
            const line = hunkResult.patchedLines[i2];
            resultLines.push(line);
          }
          minLine = hunkResult.oldLineLastI + 1;
          prevHunkOffset = toPos + 1 - hunk.oldStart;
        }
        for (let i = minLine; i < lines.length; i++) {
          resultLines.push(lines[i]);
        }
        return resultLines.join("\n");
      }
      function applyPatches(uniDiff, options) {
        const spDiff = typeof uniDiff === "string" ? (0, parse_js_1.parsePatch)(uniDiff) : uniDiff;
        let currentIndex = 0;
        function processIndex() {
          const index = spDiff[currentIndex++];
          if (!index) {
            return options.complete();
          }
          options.loadFile(index, function(err, data) {
            if (err) {
              return options.complete(err);
            }
            const updatedContent = applyPatch(data, index, options);
            options.patched(index, updatedContent, function(err2) {
              if (err2) {
                return options.complete(err2);
              }
              processIndex();
            });
          });
        }
        processIndex();
      }
    }
  });

  // node_modules/diff/libcjs/patch/reverse.js
  var require_reverse = __commonJS({
    "node_modules/diff/libcjs/patch/reverse.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.reversePatch = reversePatch;
      function swapPrefix(fileName) {
        if (fileName === void 0 || fileName === "/dev/null") {
          return fileName;
        }
        if (fileName.startsWith("a/")) {
          return "b/" + fileName.slice(2);
        }
        if (fileName.startsWith("b/")) {
          return "a/" + fileName.slice(2);
        }
        return fileName;
      }
      function reversePatch(structuredPatch) {
        if (Array.isArray(structuredPatch)) {
          return structuredPatch.map((patch) => reversePatch(patch)).reverse();
        }
        const reversed = Object.assign(Object.assign({}, structuredPatch), { oldFileName: structuredPatch.isGit ? swapPrefix(structuredPatch.newFileName) : structuredPatch.newFileName, oldHeader: structuredPatch.newHeader, newFileName: structuredPatch.isGit ? swapPrefix(structuredPatch.oldFileName) : structuredPatch.oldFileName, newHeader: structuredPatch.oldHeader, oldMode: structuredPatch.newMode, newMode: structuredPatch.oldMode, isCreate: structuredPatch.isDelete, isDelete: structuredPatch.isCreate, hunks: structuredPatch.hunks.map((hunk) => {
          return {
            oldLines: hunk.newLines,
            oldStart: hunk.newStart,
            newLines: hunk.oldLines,
            newStart: hunk.oldStart,
            lines: hunk.lines.map((l) => {
              if (l.startsWith("-")) {
                return `+${l.slice(1)}`;
              }
              if (l.startsWith("+")) {
                return `-${l.slice(1)}`;
              }
              return l;
            })
          };
        }) });
        if (structuredPatch.isCopy) {
          reversed.newFileName = "/dev/null";
          reversed.newHeader = void 0;
          reversed.isDelete = true;
          delete reversed.isCreate;
          delete reversed.isCopy;
          delete reversed.isRename;
          reversed.hunks = [];
        }
        return reversed;
      }
    }
  });

  // node_modules/diff/libcjs/patch/create.js
  var require_create = __commonJS({
    "node_modules/diff/libcjs/patch/create.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.OMIT_HEADERS = exports.FILE_HEADERS_ONLY = exports.INCLUDE_HEADERS = void 0;
      exports.structuredPatch = structuredPatch;
      exports.formatPatch = formatPatch;
      exports.createTwoFilesPatch = createTwoFilesPatch;
      exports.createPatch = createPatch;
      var line_js_1 = require_line();
      function needsQuoting(s) {
        for (let i = 0; i < s.length; i++) {
          if (s[i] < " " || s[i] > "~" || s[i] === '"' || s[i] === "\\") {
            return true;
          }
        }
        return false;
      }
      function quoteFileNameIfNeeded(s) {
        if (!needsQuoting(s)) {
          return s;
        }
        let result = '"';
        const bytes = new TextEncoder().encode(s);
        let i = 0;
        while (i < bytes.length) {
          const b = bytes[i];
          if (b === 7) {
            result += "\\a";
          } else if (b === 8) {
            result += "\\b";
          } else if (b === 9) {
            result += "\\t";
          } else if (b === 10) {
            result += "\\n";
          } else if (b === 11) {
            result += "\\v";
          } else if (b === 12) {
            result += "\\f";
          } else if (b === 13) {
            result += "\\r";
          } else if (b === 34) {
            result += '\\"';
          } else if (b === 92) {
            result += "\\\\";
          } else if (b >= 32 && b <= 126) {
            result += String.fromCharCode(b);
          } else {
            result += "\\" + b.toString(8).padStart(3, "0");
          }
          i++;
        }
        result += '"';
        return result;
      }
      exports.INCLUDE_HEADERS = {
        includeIndex: true,
        includeUnderline: true,
        includeFileHeaders: true
      };
      exports.FILE_HEADERS_ONLY = {
        includeIndex: false,
        includeUnderline: false,
        includeFileHeaders: true
      };
      exports.OMIT_HEADERS = {
        includeIndex: false,
        includeUnderline: false,
        includeFileHeaders: false
      };
      function structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
        let optionsObj;
        if (!options) {
          optionsObj = {};
        } else if (typeof options === "function") {
          optionsObj = { callback: options };
        } else {
          optionsObj = options;
        }
        if (typeof optionsObj.context === "undefined") {
          optionsObj.context = 4;
        }
        const context = optionsObj.context;
        if (optionsObj.newlineIsToken) {
          throw new Error("newlineIsToken may not be used with patch-generation functions, only with diffing functions");
        }
        if (!optionsObj.callback) {
          return diffLinesResultToPatch((0, line_js_1.diffLines)(oldStr, newStr, optionsObj));
        } else {
          const { callback } = optionsObj;
          (0, line_js_1.diffLines)(oldStr, newStr, Object.assign(Object.assign({}, optionsObj), { callback: (diff) => {
            const patch = diffLinesResultToPatch(diff);
            callback(patch);
          } }));
        }
        function diffLinesResultToPatch(diff) {
          if (!diff) {
            return;
          }
          diff.push({ value: "", lines: [] });
          function contextLines(lines) {
            return lines.map(function(entry) {
              return " " + entry;
            });
          }
          const hunks = [];
          let oldRangeStart = 0, newRangeStart = 0, curRange = [], oldLine = 1, newLine = 1;
          for (let i = 0; i < diff.length; i++) {
            const current = diff[i], lines = current.lines || splitLines(current.value);
            current.lines = lines;
            if (current.added || current.removed) {
              if (!oldRangeStart) {
                const prev = diff[i - 1];
                oldRangeStart = oldLine;
                newRangeStart = newLine;
                if (prev) {
                  curRange = context > 0 ? contextLines(prev.lines.slice(-context)) : [];
                  oldRangeStart -= curRange.length;
                  newRangeStart -= curRange.length;
                }
              }
              for (const line of lines) {
                curRange.push((current.added ? "+" : "-") + line);
              }
              if (current.added) {
                newLine += lines.length;
              } else {
                oldLine += lines.length;
              }
            } else {
              if (oldRangeStart) {
                if (lines.length <= context * 2 && i < diff.length - 2) {
                  for (const line of contextLines(lines)) {
                    curRange.push(line);
                  }
                } else {
                  const contextSize = Math.min(lines.length, context);
                  for (const line of contextLines(lines.slice(0, contextSize))) {
                    curRange.push(line);
                  }
                  const hunk = {
                    oldStart: oldRangeStart,
                    oldLines: oldLine - oldRangeStart + contextSize,
                    newStart: newRangeStart,
                    newLines: newLine - newRangeStart + contextSize,
                    lines: curRange
                  };
                  hunks.push(hunk);
                  oldRangeStart = 0;
                  newRangeStart = 0;
                  curRange = [];
                }
              }
              oldLine += lines.length;
              newLine += lines.length;
            }
          }
          for (const hunk of hunks) {
            for (let i = 0; i < hunk.lines.length; i++) {
              if (hunk.lines[i].endsWith("\n")) {
                hunk.lines[i] = hunk.lines[i].slice(0, -1);
              } else {
                hunk.lines.splice(i + 1, 0, "\\ No newline at end of file");
                i++;
              }
            }
          }
          return {
            oldFileName,
            newFileName,
            oldHeader,
            newHeader,
            hunks
          };
        }
      }
      function formatPatch(patch, headerOptions) {
        var _a, _b, _c, _d, _e, _f;
        if (!headerOptions) {
          headerOptions = exports.INCLUDE_HEADERS;
        }
        if (Array.isArray(patch)) {
          if (patch.length > 1 && !headerOptions.includeFileHeaders && !patch.every((p) => p.isGit)) {
            throw new Error("Cannot omit file headers on a multi-file patch. (The result would be unparseable; how would a tool trying to apply the patch know which changes are to which file?)");
          }
          return patch.map((p) => formatPatch(p, headerOptions)).join("\n");
        }
        const ret = [];
        if (patch.isGit) {
          headerOptions = exports.INCLUDE_HEADERS;
          if (!patch.oldFileName) {
            throw new Error("oldFileName must be specified for Git patches");
          }
          if (!patch.newFileName) {
            throw new Error("newFileName must be specified for Git patches");
          }
          let gitOldName = patch.oldFileName;
          let gitNewName = patch.newFileName;
          if (patch.isCreate && gitOldName === "/dev/null") {
            gitOldName = gitNewName.replace(/^b\//, "a/");
          } else if (patch.isDelete && gitNewName === "/dev/null") {
            gitNewName = gitOldName.replace(/^a\//, "b/");
          }
          ret.push("diff --git " + quoteFileNameIfNeeded(gitOldName) + " " + quoteFileNameIfNeeded(gitNewName));
          if (patch.isDelete) {
            ret.push("deleted file mode " + ((_a = patch.oldMode) !== null && _a !== void 0 ? _a : "100644"));
          }
          if (patch.isCreate) {
            ret.push("new file mode " + ((_b = patch.newMode) !== null && _b !== void 0 ? _b : "100644"));
          }
          if (patch.oldMode && patch.newMode && !patch.isDelete && !patch.isCreate) {
            ret.push("old mode " + patch.oldMode);
            ret.push("new mode " + patch.newMode);
          }
          if (patch.isRename) {
            ret.push("rename from " + quoteFileNameIfNeeded(((_c = patch.oldFileName) !== null && _c !== void 0 ? _c : "").replace(/^a\//, "")));
            ret.push("rename to " + quoteFileNameIfNeeded(((_d = patch.newFileName) !== null && _d !== void 0 ? _d : "").replace(/^b\//, "")));
          }
          if (patch.isCopy) {
            ret.push("copy from " + quoteFileNameIfNeeded(((_e = patch.oldFileName) !== null && _e !== void 0 ? _e : "").replace(/^a\//, "")));
            ret.push("copy to " + quoteFileNameIfNeeded(((_f = patch.newFileName) !== null && _f !== void 0 ? _f : "").replace(/^b\//, "")));
          }
        } else {
          if (headerOptions.includeIndex && patch.oldFileName == patch.newFileName && patch.oldFileName !== void 0) {
            ret.push("Index: " + patch.oldFileName);
          }
          if (headerOptions.includeUnderline) {
            ret.push("===================================================================");
          }
        }
        const hasHunks = patch.hunks.length > 0;
        if (headerOptions.includeFileHeaders && patch.oldFileName !== void 0 && patch.newFileName !== void 0 && (!patch.isGit || hasHunks)) {
          ret.push("--- " + quoteFileNameIfNeeded(patch.oldFileName) + (patch.oldHeader ? "	" + patch.oldHeader : ""));
          ret.push("+++ " + quoteFileNameIfNeeded(patch.newFileName) + (patch.newHeader ? "	" + patch.newHeader : ""));
        }
        for (let i = 0; i < patch.hunks.length; i++) {
          const hunk = patch.hunks[i];
          const oldStart = hunk.oldLines === 0 ? hunk.oldStart - 1 : hunk.oldStart;
          const newStart = hunk.newLines === 0 ? hunk.newStart - 1 : hunk.newStart;
          ret.push("@@ -" + oldStart + "," + hunk.oldLines + " +" + newStart + "," + hunk.newLines + " @@");
          for (const line of hunk.lines) {
            ret.push(line);
          }
        }
        return ret.join("\n") + "\n";
      }
      function createTwoFilesPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
        if (typeof options === "function") {
          options = { callback: options };
        }
        if (!(options === null || options === void 0 ? void 0 : options.callback)) {
          const patchObj = structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options);
          if (!patchObj) {
            return;
          }
          return formatPatch(patchObj, options === null || options === void 0 ? void 0 : options.headerOptions);
        } else {
          const { callback } = options;
          structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, Object.assign(Object.assign({}, options), { callback: (patchObj) => {
            if (!patchObj) {
              callback(void 0);
            } else {
              callback(formatPatch(patchObj, options.headerOptions));
            }
          } }));
        }
      }
      function createPatch(fileName, oldStr, newStr, oldHeader, newHeader, options) {
        return createTwoFilesPatch(fileName, fileName, oldStr, newStr, oldHeader, newHeader, options);
      }
      function splitLines(text) {
        const hasTrailingNl = text.endsWith("\n");
        const result = text.split("\n").map((line) => line + "\n");
        if (hasTrailingNl) {
          result.pop();
        } else {
          result.push(result.pop().slice(0, -1));
        }
        return result;
      }
    }
  });

  // node_modules/diff/libcjs/convert/dmp.js
  var require_dmp = __commonJS({
    "node_modules/diff/libcjs/convert/dmp.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.convertChangesToDMP = convertChangesToDMP;
      function convertChangesToDMP(changes) {
        const ret = [];
        let change, operation;
        for (let i = 0; i < changes.length; i++) {
          change = changes[i];
          if (change.added) {
            operation = 1;
          } else if (change.removed) {
            operation = -1;
          } else {
            operation = 0;
          }
          ret.push([operation, change.value]);
        }
        return ret;
      }
    }
  });

  // node_modules/diff/libcjs/convert/xml.js
  var require_xml = __commonJS({
    "node_modules/diff/libcjs/convert/xml.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.convertChangesToXML = convertChangesToXML;
      function convertChangesToXML(changes) {
        const ret = [];
        for (let i = 0; i < changes.length; i++) {
          const change = changes[i];
          if (change.added) {
            ret.push("<ins>");
          } else if (change.removed) {
            ret.push("<del>");
          }
          ret.push(escapeHTML(change.value));
          if (change.added) {
            ret.push("</ins>");
          } else if (change.removed) {
            ret.push("</del>");
          }
        }
        return ret.join("");
      }
      function escapeHTML(s) {
        let n = s;
        n = n.replace(/&/g, "&amp;");
        n = n.replace(/</g, "&lt;");
        n = n.replace(/>/g, "&gt;");
        n = n.replace(/"/g, "&quot;");
        return n;
      }
    }
  });

  // node_modules/diff/libcjs/index.js
  var require_libcjs = __commonJS({
    "node_modules/diff/libcjs/index.js"(exports) {
      "use strict";
      var __importDefault = exports && exports.__importDefault || function(mod) {
        return mod && mod.__esModule ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.canonicalize = exports.convertChangesToXML = exports.convertChangesToDMP = exports.reversePatch = exports.parsePatch = exports.applyPatches = exports.applyPatch = exports.OMIT_HEADERS = exports.FILE_HEADERS_ONLY = exports.INCLUDE_HEADERS = exports.formatPatch = exports.createPatch = exports.createTwoFilesPatch = exports.structuredPatch = exports.arrayDiff = exports.diffArrays = exports.jsonDiff = exports.diffJson = exports.cssDiff = exports.diffCss = exports.sentenceDiff = exports.diffSentences = exports.diffTrimmedLines = exports.lineDiff = exports.diffLines = exports.wordsWithSpaceDiff = exports.diffWordsWithSpace = exports.wordDiff = exports.diffWords = exports.characterDiff = exports.diffChars = exports.Diff = void 0;
      var base_js_1 = __importDefault(require_base());
      exports.Diff = base_js_1.default;
      var character_js_1 = require_character();
      Object.defineProperty(exports, "diffChars", { enumerable: true, get: function() {
        return character_js_1.diffChars;
      } });
      Object.defineProperty(exports, "characterDiff", { enumerable: true, get: function() {
        return character_js_1.characterDiff;
      } });
      var word_js_1 = require_word();
      Object.defineProperty(exports, "diffWords", { enumerable: true, get: function() {
        return word_js_1.diffWords;
      } });
      Object.defineProperty(exports, "diffWordsWithSpace", { enumerable: true, get: function() {
        return word_js_1.diffWordsWithSpace;
      } });
      Object.defineProperty(exports, "wordDiff", { enumerable: true, get: function() {
        return word_js_1.wordDiff;
      } });
      Object.defineProperty(exports, "wordsWithSpaceDiff", { enumerable: true, get: function() {
        return word_js_1.wordsWithSpaceDiff;
      } });
      var line_js_1 = require_line();
      Object.defineProperty(exports, "diffLines", { enumerable: true, get: function() {
        return line_js_1.diffLines;
      } });
      Object.defineProperty(exports, "diffTrimmedLines", { enumerable: true, get: function() {
        return line_js_1.diffTrimmedLines;
      } });
      Object.defineProperty(exports, "lineDiff", { enumerable: true, get: function() {
        return line_js_1.lineDiff;
      } });
      var sentence_js_1 = require_sentence();
      Object.defineProperty(exports, "diffSentences", { enumerable: true, get: function() {
        return sentence_js_1.diffSentences;
      } });
      Object.defineProperty(exports, "sentenceDiff", { enumerable: true, get: function() {
        return sentence_js_1.sentenceDiff;
      } });
      var css_js_1 = require_css();
      Object.defineProperty(exports, "diffCss", { enumerable: true, get: function() {
        return css_js_1.diffCss;
      } });
      Object.defineProperty(exports, "cssDiff", { enumerable: true, get: function() {
        return css_js_1.cssDiff;
      } });
      var json_js_1 = require_json();
      Object.defineProperty(exports, "diffJson", { enumerable: true, get: function() {
        return json_js_1.diffJson;
      } });
      Object.defineProperty(exports, "canonicalize", { enumerable: true, get: function() {
        return json_js_1.canonicalize;
      } });
      Object.defineProperty(exports, "jsonDiff", { enumerable: true, get: function() {
        return json_js_1.jsonDiff;
      } });
      var array_js_1 = require_array();
      Object.defineProperty(exports, "diffArrays", { enumerable: true, get: function() {
        return array_js_1.diffArrays;
      } });
      Object.defineProperty(exports, "arrayDiff", { enumerable: true, get: function() {
        return array_js_1.arrayDiff;
      } });
      var apply_js_1 = require_apply();
      Object.defineProperty(exports, "applyPatch", { enumerable: true, get: function() {
        return apply_js_1.applyPatch;
      } });
      Object.defineProperty(exports, "applyPatches", { enumerable: true, get: function() {
        return apply_js_1.applyPatches;
      } });
      var parse_js_1 = require_parse();
      Object.defineProperty(exports, "parsePatch", { enumerable: true, get: function() {
        return parse_js_1.parsePatch;
      } });
      var reverse_js_1 = require_reverse();
      Object.defineProperty(exports, "reversePatch", { enumerable: true, get: function() {
        return reverse_js_1.reversePatch;
      } });
      var create_js_1 = require_create();
      Object.defineProperty(exports, "structuredPatch", { enumerable: true, get: function() {
        return create_js_1.structuredPatch;
      } });
      Object.defineProperty(exports, "createTwoFilesPatch", { enumerable: true, get: function() {
        return create_js_1.createTwoFilesPatch;
      } });
      Object.defineProperty(exports, "createPatch", { enumerable: true, get: function() {
        return create_js_1.createPatch;
      } });
      Object.defineProperty(exports, "formatPatch", { enumerable: true, get: function() {
        return create_js_1.formatPatch;
      } });
      Object.defineProperty(exports, "INCLUDE_HEADERS", { enumerable: true, get: function() {
        return create_js_1.INCLUDE_HEADERS;
      } });
      Object.defineProperty(exports, "FILE_HEADERS_ONLY", { enumerable: true, get: function() {
        return create_js_1.FILE_HEADERS_ONLY;
      } });
      Object.defineProperty(exports, "OMIT_HEADERS", { enumerable: true, get: function() {
        return create_js_1.OMIT_HEADERS;
      } });
      var dmp_js_1 = require_dmp();
      Object.defineProperty(exports, "convertChangesToDMP", { enumerable: true, get: function() {
        return dmp_js_1.convertChangesToDMP;
      } });
      var xml_js_1 = require_xml();
      Object.defineProperty(exports, "convertChangesToXML", { enumerable: true, get: function() {
        return xml_js_1.convertChangesToXML;
      } });
    }
  });

  // lib/diff.js
  var require_diff = __commonJS({
    "lib/diff.js"(exports, module) {
      "use strict";
      var EDITOR_FIELDS = /* @__PURE__ */ new Set([
        "changed",
        "dirty",
        "_def",
        "_alias",
        "_config",
        "_inputs",
        "_outputs",
        "x",
        "y",
        "w",
        "h"
      ]);
      var CREDENTIAL_FIELDS = /* @__PURE__ */ new Set(["credentials", "credential", "credentialsSecret"]);
      var LONG_TEXT_FIELDS = /* @__PURE__ */ new Set(["func", "initialize", "finalize", "template", "info"]);
      function isCredentialKey(key) {
        return CREDENTIAL_FIELDS.has(key) || /^(_?credential|credentials?)/i.test(key);
      }
      function normalizeNode(node) {
        if (!node || typeof node !== "object") return null;
        const result = {};
        for (const key of Object.keys(node).sort()) {
          if (EDITOR_FIELDS.has(key) || isCredentialKey(key)) continue;
          result[key] = node[key];
        }
        return result;
      }
      function stableEqual(a, b) {
        if (Object.is(a, b)) return true;
        if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
        if (Array.isArray(a) !== Array.isArray(b)) return false;
        if (Array.isArray(a)) {
          if (a.length !== b.length) return false;
          for (let i = 0; i < a.length; i++) if (!stableEqual(a[i], b[i])) return false;
          return true;
        }
        const ak = Object.keys(a).sort();
        const bk = Object.keys(b).sort();
        if (ak.length !== bk.length) return false;
        for (let i = 0; i < ak.length; i++) {
          const key = ak[i];
          if (key !== bk[i] || !stableEqual(a[key], b[key])) return false;
        }
        return true;
      }
      function tabName(node) {
        return node?.label || node?.name || node?.id || "";
      }
      function nodePosition(node) {
        return { x: Number(node?.x ?? 0), y: Number(node?.y ?? 0) };
      }
      function textKeys(before, after) {
        const keys = /* @__PURE__ */ new Set();
        for (const key of Object.keys(before || {})) {
          if (typeof before[key] === "string" && (LONG_TEXT_FIELDS.has(key) || before[key].length > 200)) keys.add(key);
        }
        for (const key of Object.keys(after || {})) {
          if (typeof after[key] === "string" && (LONG_TEXT_FIELDS.has(key) || after[key].length > 200)) keys.add(key);
        }
        return [...keys].sort();
      }
      function lineDiff(before, after) {
        const { diffLines } = require_libcjs();
        return diffLines(String(before ?? ""), String(after ?? "")).map((part) => ({
          type: part.added ? "added" : part.removed ? "removed" : "unchanged",
          value: part.value
        }));
      }
      function diffFlows(before = [], after = []) {
        const beforeNodes = new Map(before.filter(Boolean).map((node) => [node.id, node]));
        const afterNodes = new Map(after.filter(Boolean).map((node) => [node.id, node]));
        const changes = [];
        const tabChanges = /* @__PURE__ */ new Map();
        const workspaces = /* @__PURE__ */ new Map();
        for (const node of afterNodes.values()) {
          if (node.type === "tab" || node.type === "subflow") {
            workspaces.set(node.id, { id: node.id, name: tabName(node), kind: node.type, order: workspaces.size });
          }
        }
        for (const node of beforeNodes.values()) {
          if ((node.type === "tab" || node.type === "subflow") && !workspaces.has(node.id)) {
            workspaces.set(node.id, { id: node.id, name: tabName(node), kind: node.type, order: workspaces.size });
          }
        }
        const workspaceOrder = new Map([...workspaces.values()].map((workspace, index) => [workspace.id, index]));
        for (const [id, afterNode] of afterNodes) {
          const beforeNode = beforeNodes.get(id);
          if (afterNode.type === "tab" || afterNode.type === "subflow") {
            if (!beforeNode) {
              tabChanges.set(id, {
                id,
                kind: afterNode.type,
                name: tabName(afterNode),
                properties: ["added"]
              });
            }
            continue;
          }
          if (!beforeNode) {
            const entry = {
              id,
              type: "added",
              nodeType: afterNode.type,
              tab: afterNode.z || afterNode.id,
              tabName: workspaces.get(afterNode.z || afterNode.id)?.name || afterNode.z || afterNode.id,
              name: afterNode.name || afterNode.label || afterNode.type || afterNode.id,
              position: nodePosition(afterNode),
              properties: [],
              textDiff: {}
            };
            changes.push(entry);
            continue;
          }
          const beforeNormalized = normalizeNode(beforeNode);
          const afterNormalized = normalizeNode(afterNode);
          const propertyChanges = [];
          const propertyDiff = {};
          const textDiff = {};
          const allKeys = /* @__PURE__ */ new Set([...Object.keys(beforeNormalized), ...Object.keys(afterNormalized)]);
          for (const key of [...allKeys].sort()) {
            if (!stableEqual(beforeNormalized[key], afterNormalized[key])) {
              propertyChanges.push(key);
              propertyDiff[key] = { before: beforeNormalized[key], after: afterNormalized[key] };
              if (textKeys(beforeNormalized, afterNormalized).includes(key)) {
                textDiff[key] = lineDiff(beforeNormalized[key], afterNormalized[key]);
              }
            }
          }
          const types = /* @__PURE__ */ new Set();
          if (propertyChanges.length) types.add("changed");
          if (beforeNode.x !== afterNode.x || beforeNode.y !== afterNode.y) types.add("moved");
          if (!stableEqual(beforeNode.wires, afterNode.wires) || !stableEqual(beforeNode.links, afterNode.links)) types.add("rewired");
          if (types.size) {
            changes.push({
              id,
              type: [...types],
              nodeType: afterNode.type,
              tab: afterNode.z || afterNode.id,
              tabName: workspaces.get(afterNode.z || afterNode.id)?.name || afterNode.z || afterNode.id,
              name: afterNode.name || afterNode.label || afterNode.type || afterNode.id,
              position: nodePosition(afterNode),
              properties: propertyChanges,
              propertyDiff,
              textDiff
            });
          }
        }
        for (const [id, beforeNode] of beforeNodes) {
          if (!afterNodes.has(id)) {
            if (beforeNode.type === "tab" || beforeNode.type === "subflow") {
              tabChanges.set(id, {
                id,
                kind: beforeNode.type,
                name: tabName(beforeNode),
                properties: ["removed"]
              });
              continue;
            }
            changes.push({
              id,
              type: "removed",
              nodeType: beforeNode.type,
              tab: beforeNode.z || beforeNode.id,
              tabName: workspaces.get(beforeNode.z || beforeNode.id)?.name || beforeNode.z || beforeNode.id,
              name: beforeNode.name || beforeNode.label || beforeNode.type || beforeNode.id,
              position: nodePosition(beforeNode),
              properties: [],
              textDiff: {}
            });
          }
        }
        for (const [id, afterNode] of afterNodes) {
          if (afterNode.type !== "tab" && afterNode.type !== "subflow") continue;
          const beforeNode = beforeNodes.get(id);
          if (!beforeNode) continue;
          const keys = ["label", "name", "disabled", "info", "env"];
          const properties = keys.filter((key) => !stableEqual(beforeNode[key], afterNode[key]));
          if (properties.length) tabChanges.set(id, { id, kind: afterNode.type, name: tabName(afterNode), properties });
        }
        changes.sort((a, b) => (workspaceOrder.get(a.tab) ?? Number.MAX_SAFE_INTEGER) - (workspaceOrder.get(b.tab) ?? Number.MAX_SAFE_INTEGER) || a.position.y - b.position.y || a.position.x - b.position.x || String(a.id).localeCompare(String(b.id)));
        return {
          changes,
          tabs: [...tabChanges.values()],
          workspaces: [...workspaces.values()],
          summary: summarize(changes)
        };
      }
      function summarize(changes) {
        const counts = { added: 0, removed: 0, changed: 0, moved: 0, rewired: 0 };
        for (const change of changes) {
          const types = Array.isArray(change.type) ? change.type : [change.type];
          for (const type of types) if (type in counts) counts[type]++;
        }
        return counts;
      }
      function diffResources(baseline, current) {
        const toMap = (atlas) => {
          if (!atlas || !Array.isArray(atlas.resources)) {
            throw new TypeError("Atlas data must contain a resources array");
          }
          const resources = /* @__PURE__ */ new Map();
          for (const resource of atlas.resources) {
            if (!resource || typeof resource.kind !== "string" || typeof resource.name !== "string") {
              throw new TypeError("Atlas resources must have string kind and name fields");
            }
            const key = `${resource.kind}\0${resource.name}`;
            if (resources.has(key)) throw new TypeError(`Duplicate Atlas resource: ${resource.kind} ${resource.name}`);
            resources.set(key, resource);
          }
          return resources;
        };
        const baselineResources = toMap(baseline);
        const currentResources = toMap(current);
        const changes = [];
        currentResources.forEach((resource, key) => {
          const previous = baselineResources.get(key);
          if (!previous) changes.push({ type: "added", kind: resource.kind, name: resource.name });
          else if (!stableEqual(previous, resource)) changes.push({ type: "changed", kind: resource.kind, name: resource.name });
        });
        baselineResources.forEach((resource, key) => {
          if (!currentResources.has(key)) changes.push({ type: "removed", kind: resource.kind, name: resource.name });
        });
        return changes;
      }
      function copySummary(result) {
        const lines = [
          "## Review summary",
          "",
          `- Added: ${result.summary.added}`,
          `- Removed: ${result.summary.removed}`,
          `- Changed: ${result.summary.changed}`,
          `- Moved: ${result.summary.moved}`,
          `- Rewired: ${result.summary.rewired}`
        ];
        if (result.tabs.length) {
          lines.push("", "### Tabs / subflows");
          for (const tab of result.tabs) lines.push(`- ${tab.name} (${tab.kind}: ${tab.properties.join(", ")})`);
        }
        if (result.workspaces?.length) {
          lines.push("", "### Change counts by tab");
          for (const workspace of result.workspaces) {
            const count = result.changes.filter((change) => change.tab === workspace.id).length;
            if (count) lines.push(`- ${workspace.name}: ${count}`);
          }
        }
        if (result.changes.length) {
          lines.push("", "### Nodes");
          for (const change of result.changes) {
            const types = Array.isArray(change.type) ? change.type.join(", ") : change.type;
            lines.push(`- ${change.name} [${types}] (${change.nodeType || "unknown"}, ${change.id})`);
          }
        }
        if (result.resources?.length) {
          lines.push("", "### Atlas resources");
          for (const resource of result.resources) {
            lines.push(`- ${resource.type}: ${resource.kind} ${resource.name}`);
          }
        }
        return lines.join("\n");
      }
      module.exports = { diffFlows, diffResources, normalizeNode, summarize, copySummary, lineDiff };
    }
  });

  // scripts/browser-entry.js
  var require_browser_entry = __commonJS({
    "scripts/browser-entry.js"() {
      globalThis.RedkernReviewDiff = require_diff();
    }
  });
  require_browser_entry();
})();
