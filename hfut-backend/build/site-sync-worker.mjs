var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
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

// node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
var init_utils = __esm({
  "node_modules/unenv/dist/runtime/_internal/utils.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    __name(createNotImplementedError, "createNotImplementedError");
    __name(notImplemented, "notImplemented");
  }
});

// node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin, _performanceNow, nodeTiming, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceResourceTiming, PerformanceObserverEntryList, Performance, PerformanceObserver, performance;
var init_performance = __esm({
  "node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    init_utils();
    _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
    _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
    nodeTiming = {
      name: "node",
      entryType: "node",
      startTime: 0,
      duration: 0,
      nodeStart: 0,
      v8Start: 0,
      bootstrapComplete: 0,
      environment: 0,
      loopStart: 0,
      loopExit: 0,
      idleTime: 0,
      uvMetricsInfo: {
        loopCount: 0,
        events: 0,
        eventsWaiting: 0
      },
      detail: void 0,
      toJSON() {
        return this;
      }
    };
    PerformanceEntry = class {
      static {
        __name(this, "PerformanceEntry");
      }
      __unenv__ = true;
      detail;
      entryType = "event";
      name;
      startTime;
      constructor(name, options) {
        this.name = name;
        this.startTime = options?.startTime || _performanceNow();
        this.detail = options?.detail;
      }
      get duration() {
        return _performanceNow() - this.startTime;
      }
      toJSON() {
        return {
          name: this.name,
          entryType: this.entryType,
          startTime: this.startTime,
          duration: this.duration,
          detail: this.detail
        };
      }
    };
    PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
      static {
        __name(this, "PerformanceMark");
      }
      entryType = "mark";
      constructor() {
        super(...arguments);
      }
      get duration() {
        return 0;
      }
    };
    PerformanceMeasure = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceMeasure");
      }
      entryType = "measure";
    };
    PerformanceResourceTiming = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceResourceTiming");
      }
      entryType = "resource";
      serverTiming = [];
      connectEnd = 0;
      connectStart = 0;
      decodedBodySize = 0;
      domainLookupEnd = 0;
      domainLookupStart = 0;
      encodedBodySize = 0;
      fetchStart = 0;
      initiatorType = "";
      name = "";
      nextHopProtocol = "";
      redirectEnd = 0;
      redirectStart = 0;
      requestStart = 0;
      responseEnd = 0;
      responseStart = 0;
      secureConnectionStart = 0;
      startTime = 0;
      transferSize = 0;
      workerStart = 0;
      responseStatus = 0;
    };
    PerformanceObserverEntryList = class {
      static {
        __name(this, "PerformanceObserverEntryList");
      }
      __unenv__ = true;
      getEntries() {
        return [];
      }
      getEntriesByName(_name, _type) {
        return [];
      }
      getEntriesByType(type) {
        return [];
      }
    };
    Performance = class {
      static {
        __name(this, "Performance");
      }
      __unenv__ = true;
      timeOrigin = _timeOrigin;
      eventCounts = /* @__PURE__ */ new Map();
      _entries = [];
      _resourceTimingBufferSize = 0;
      navigation = void 0;
      timing = void 0;
      timerify(_fn, _options) {
        throw createNotImplementedError("Performance.timerify");
      }
      get nodeTiming() {
        return nodeTiming;
      }
      eventLoopUtilization() {
        return {};
      }
      markResourceTiming() {
        return new PerformanceResourceTiming("");
      }
      onresourcetimingbufferfull = null;
      now() {
        if (this.timeOrigin === _timeOrigin) {
          return _performanceNow();
        }
        return Date.now() - this.timeOrigin;
      }
      clearMarks(markName) {
        this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
      }
      clearMeasures(measureName) {
        this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
      }
      clearResourceTimings() {
        this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
      }
      getEntries() {
        return this._entries;
      }
      getEntriesByName(name, type) {
        return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
      }
      getEntriesByType(type) {
        return this._entries.filter((e) => e.entryType === type);
      }
      mark(name, options) {
        const entry = new PerformanceMark(name, options);
        this._entries.push(entry);
        return entry;
      }
      measure(measureName, startOrMeasureOptions, endMark) {
        let start;
        let end;
        if (typeof startOrMeasureOptions === "string") {
          start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
          end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
        } else {
          start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
          end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
        }
        const entry = new PerformanceMeasure(measureName, {
          startTime: start,
          detail: {
            start,
            end
          }
        });
        this._entries.push(entry);
        return entry;
      }
      setResourceTimingBufferSize(maxSize) {
        this._resourceTimingBufferSize = maxSize;
      }
      addEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.addEventListener");
      }
      removeEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.removeEventListener");
      }
      dispatchEvent(event) {
        throw createNotImplementedError("Performance.dispatchEvent");
      }
      toJSON() {
        return this;
      }
    };
    PerformanceObserver = class {
      static {
        __name(this, "PerformanceObserver");
      }
      __unenv__ = true;
      static supportedEntryTypes = [];
      _callback = null;
      constructor(callback) {
        this._callback = callback;
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        throw createNotImplementedError("PerformanceObserver.disconnect");
      }
      observe(options) {
        throw createNotImplementedError("PerformanceObserver.observe");
      }
      bind(fn) {
        return fn;
      }
      runInAsyncScope(fn, thisArg, ...args) {
        return fn.call(thisArg, ...args);
      }
      asyncId() {
        return 0;
      }
      triggerAsyncId() {
        return 0;
      }
      emitDestroy() {
        return this;
      }
    };
    performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
  }
});

// node_modules/unenv/dist/runtime/node/perf_hooks.mjs
var init_perf_hooks = __esm({
  "node_modules/unenv/dist/runtime/node/perf_hooks.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    init_performance();
  }
});

// node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
var init_performance2 = __esm({
  "node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs"() {
    init_perf_hooks();
    if (!("__unenv__" in performance)) {
      const proto = Performance.prototype;
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key !== "constructor" && !(key in performance)) {
          const desc = Object.getOwnPropertyDescriptor(proto, key);
          if (desc) {
            Object.defineProperty(performance, key, desc);
          }
        }
      }
    }
    globalThis.performance = performance;
    globalThis.Performance = Performance;
    globalThis.PerformanceEntry = PerformanceEntry;
    globalThis.PerformanceMark = PerformanceMark;
    globalThis.PerformanceMeasure = PerformanceMeasure;
    globalThis.PerformanceObserver = PerformanceObserver;
    globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
    globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
  }
});

// node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime;
var init_hrtime = __esm({
  "node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
      const now = Date.now();
      const seconds = Math.trunc(now / 1e3);
      const nanos = now % 1e3 * 1e6;
      if (startTime) {
        let diffSeconds = seconds - startTime[0];
        let diffNanos = nanos - startTime[0];
        if (diffNanos < 0) {
          diffSeconds = diffSeconds - 1;
          diffNanos = 1e9 + diffNanos;
        }
        return [diffSeconds, diffNanos];
      }
      return [seconds, nanos];
    }, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
      return BigInt(Date.now() * 1e6);
    }, "bigint") });
  }
});

// node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
var ReadStream;
var init_read_stream = __esm({
  "node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    ReadStream = class {
      static {
        __name(this, "ReadStream");
      }
      fd;
      isRaw = false;
      isTTY = false;
      constructor(fd) {
        this.fd = fd;
      }
      setRawMode(mode) {
        this.isRaw = mode;
        return this;
      }
    };
  }
});

// node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
var WriteStream;
var init_write_stream = __esm({
  "node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    WriteStream = class {
      static {
        __name(this, "WriteStream");
      }
      fd;
      columns = 80;
      rows = 24;
      isTTY = false;
      constructor(fd) {
        this.fd = fd;
      }
      clearLine(dir, callback) {
        callback && callback();
        return false;
      }
      clearScreenDown(callback) {
        callback && callback();
        return false;
      }
      cursorTo(x, y, callback) {
        callback && typeof callback === "function" && callback();
        return false;
      }
      moveCursor(dx, dy, callback) {
        callback && callback();
        return false;
      }
      getColorDepth(env2) {
        return 1;
      }
      hasColors(count, env2) {
        return false;
      }
      getWindowSize() {
        return [this.columns, this.rows];
      }
      write(str, encoding, cb) {
        if (str instanceof Uint8Array) {
          str = new TextDecoder().decode(str);
        }
        try {
          console.log(str);
        } catch {
        }
        cb && typeof cb === "function" && cb();
        return false;
      }
    };
  }
});

// node_modules/unenv/dist/runtime/node/tty.mjs
var init_tty = __esm({
  "node_modules/unenv/dist/runtime/node/tty.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    init_read_stream();
    init_write_stream();
  }
});

// node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs
var NODE_VERSION;
var init_node_version = __esm({
  "node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    NODE_VERSION = "22.14.0";
  }
});

// node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";
var Process;
var init_process = __esm({
  "node_modules/unenv/dist/runtime/node/internal/process/process.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    init_tty();
    init_utils();
    init_node_version();
    Process = class _Process extends EventEmitter {
      static {
        __name(this, "Process");
      }
      env;
      hrtime;
      nextTick;
      constructor(impl) {
        super();
        this.env = impl.env;
        this.hrtime = impl.hrtime;
        this.nextTick = impl.nextTick;
        for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
          const value = this[prop];
          if (typeof value === "function") {
            this[prop] = value.bind(this);
          }
        }
      }
      // --- event emitter ---
      emitWarning(warning, type, code) {
        console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
      }
      emit(...args) {
        return super.emit(...args);
      }
      listeners(eventName) {
        return super.listeners(eventName);
      }
      // --- stdio (lazy initializers) ---
      #stdin;
      #stdout;
      #stderr;
      get stdin() {
        return this.#stdin ??= new ReadStream(0);
      }
      get stdout() {
        return this.#stdout ??= new WriteStream(1);
      }
      get stderr() {
        return this.#stderr ??= new WriteStream(2);
      }
      // --- cwd ---
      #cwd = "/";
      chdir(cwd2) {
        this.#cwd = cwd2;
      }
      cwd() {
        return this.#cwd;
      }
      // --- dummy props and getters ---
      arch = "";
      platform = "";
      argv = [];
      argv0 = "";
      execArgv = [];
      execPath = "";
      title = "";
      pid = 200;
      ppid = 100;
      get version() {
        return `v${NODE_VERSION}`;
      }
      get versions() {
        return { node: NODE_VERSION };
      }
      get allowedNodeEnvironmentFlags() {
        return /* @__PURE__ */ new Set();
      }
      get sourceMapsEnabled() {
        return false;
      }
      get debugPort() {
        return 0;
      }
      get throwDeprecation() {
        return false;
      }
      get traceDeprecation() {
        return false;
      }
      get features() {
        return {};
      }
      get release() {
        return {};
      }
      get connected() {
        return false;
      }
      get config() {
        return {};
      }
      get moduleLoadList() {
        return [];
      }
      constrainedMemory() {
        return 0;
      }
      availableMemory() {
        return 0;
      }
      uptime() {
        return 0;
      }
      resourceUsage() {
        return {};
      }
      // --- noop methods ---
      ref() {
      }
      unref() {
      }
      // --- unimplemented methods ---
      umask() {
        throw createNotImplementedError("process.umask");
      }
      getBuiltinModule() {
        return void 0;
      }
      getActiveResourcesInfo() {
        throw createNotImplementedError("process.getActiveResourcesInfo");
      }
      exit() {
        throw createNotImplementedError("process.exit");
      }
      reallyExit() {
        throw createNotImplementedError("process.reallyExit");
      }
      kill() {
        throw createNotImplementedError("process.kill");
      }
      abort() {
        throw createNotImplementedError("process.abort");
      }
      dlopen() {
        throw createNotImplementedError("process.dlopen");
      }
      setSourceMapsEnabled() {
        throw createNotImplementedError("process.setSourceMapsEnabled");
      }
      loadEnvFile() {
        throw createNotImplementedError("process.loadEnvFile");
      }
      disconnect() {
        throw createNotImplementedError("process.disconnect");
      }
      cpuUsage() {
        throw createNotImplementedError("process.cpuUsage");
      }
      setUncaughtExceptionCaptureCallback() {
        throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
      }
      hasUncaughtExceptionCaptureCallback() {
        throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
      }
      initgroups() {
        throw createNotImplementedError("process.initgroups");
      }
      openStdin() {
        throw createNotImplementedError("process.openStdin");
      }
      assert() {
        throw createNotImplementedError("process.assert");
      }
      binding() {
        throw createNotImplementedError("process.binding");
      }
      // --- attached interfaces ---
      permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
      report = {
        directory: "",
        filename: "",
        signal: "SIGUSR2",
        compact: false,
        reportOnFatalError: false,
        reportOnSignal: false,
        reportOnUncaughtException: false,
        getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
        writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
      };
      finalization = {
        register: /* @__PURE__ */ notImplemented("process.finalization.register"),
        unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
        registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
      };
      memoryUsage = Object.assign(() => ({
        arrayBuffers: 0,
        rss: 0,
        external: 0,
        heapTotal: 0,
        heapUsed: 0
      }), { rss: /* @__PURE__ */ __name(() => 0, "rss") });
      // --- undefined props ---
      mainModule = void 0;
      domain = void 0;
      // optional
      send = void 0;
      exitCode = void 0;
      channel = void 0;
      getegid = void 0;
      geteuid = void 0;
      getgid = void 0;
      getgroups = void 0;
      getuid = void 0;
      setegid = void 0;
      seteuid = void 0;
      setgid = void 0;
      setgroups = void 0;
      setuid = void 0;
      // internals
      _events = void 0;
      _eventsCount = void 0;
      _exiting = void 0;
      _maxListeners = void 0;
      _debugEnd = void 0;
      _debugProcess = void 0;
      _fatalException = void 0;
      _getActiveHandles = void 0;
      _getActiveRequests = void 0;
      _kill = void 0;
      _preload_modules = void 0;
      _rawDebug = void 0;
      _startProfilerIdleNotifier = void 0;
      _stopProfilerIdleNotifier = void 0;
      _tickCallback = void 0;
      _disconnect = void 0;
      _handleQueue = void 0;
      _pendingMessage = void 0;
      _channel = void 0;
      _send = void 0;
      _linkedBinding = void 0;
    };
  }
});

// node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess, getBuiltinModule, workerdProcess, unenvProcess, exit, features, platform, _channel, _debugEnd, _debugProcess, _disconnect, _events, _eventsCount, _exiting, _fatalException, _getActiveHandles, _getActiveRequests, _handleQueue, _kill, _linkedBinding, _maxListeners, _pendingMessage, _preload_modules, _rawDebug, _send, _startProfilerIdleNotifier, _stopProfilerIdleNotifier, _tickCallback, abort, addListener, allowedNodeEnvironmentFlags, arch, argv, argv0, assert, availableMemory, binding, channel, chdir, config, connected, constrainedMemory, cpuUsage, cwd, debugPort, disconnect, dlopen, domain, emit, emitWarning, env, eventNames, execArgv, execPath, exitCode, finalization, getActiveResourcesInfo, getegid, geteuid, getgid, getgroups, getMaxListeners, getuid, hasUncaughtExceptionCaptureCallback, hrtime3, initgroups, kill, listenerCount, listeners, loadEnvFile, mainModule, memoryUsage, moduleLoadList, nextTick, off, on, once, openStdin, permission, pid, ppid, prependListener, prependOnceListener, rawListeners, reallyExit, ref, release, removeAllListeners, removeListener, report, resourceUsage, send, setegid, seteuid, setgid, setgroups, setMaxListeners, setSourceMapsEnabled, setuid, setUncaughtExceptionCaptureCallback, sourceMapsEnabled, stderr, stdin, stdout, throwDeprecation, title, traceDeprecation, umask, unref, uptime, version, versions, _process, process_default;
var init_process2 = __esm({
  "node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs"() {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    init_hrtime();
    init_process();
    globalProcess = globalThis["process"];
    getBuiltinModule = globalProcess.getBuiltinModule;
    workerdProcess = getBuiltinModule("node:process");
    unenvProcess = new Process({
      env: globalProcess.env,
      hrtime,
      // `nextTick` is available from workerd process v1
      nextTick: workerdProcess.nextTick
    });
    ({ exit, features, platform } = workerdProcess);
    ({
      _channel,
      _debugEnd,
      _debugProcess,
      _disconnect,
      _events,
      _eventsCount,
      _exiting,
      _fatalException,
      _getActiveHandles,
      _getActiveRequests,
      _handleQueue,
      _kill,
      _linkedBinding,
      _maxListeners,
      _pendingMessage,
      _preload_modules,
      _rawDebug,
      _send,
      _startProfilerIdleNotifier,
      _stopProfilerIdleNotifier,
      _tickCallback,
      abort,
      addListener,
      allowedNodeEnvironmentFlags,
      arch,
      argv,
      argv0,
      assert,
      availableMemory,
      binding,
      channel,
      chdir,
      config,
      connected,
      constrainedMemory,
      cpuUsage,
      cwd,
      debugPort,
      disconnect,
      dlopen,
      domain,
      emit,
      emitWarning,
      env,
      eventNames,
      execArgv,
      execPath,
      exitCode,
      finalization,
      getActiveResourcesInfo,
      getegid,
      geteuid,
      getgid,
      getgroups,
      getMaxListeners,
      getuid,
      hasUncaughtExceptionCaptureCallback,
      hrtime: hrtime3,
      initgroups,
      kill,
      listenerCount,
      listeners,
      loadEnvFile,
      mainModule,
      memoryUsage,
      moduleLoadList,
      nextTick,
      off,
      on,
      once,
      openStdin,
      permission,
      pid,
      ppid,
      prependListener,
      prependOnceListener,
      rawListeners,
      reallyExit,
      ref,
      release,
      removeAllListeners,
      removeListener,
      report,
      resourceUsage,
      send,
      setegid,
      seteuid,
      setgid,
      setgroups,
      setMaxListeners,
      setSourceMapsEnabled,
      setuid,
      setUncaughtExceptionCaptureCallback,
      sourceMapsEnabled,
      stderr,
      stdin,
      stdout,
      throwDeprecation,
      title,
      traceDeprecation,
      umask,
      unref,
      uptime,
      version,
      versions
    } = unenvProcess);
    _process = {
      abort,
      addListener,
      allowedNodeEnvironmentFlags,
      hasUncaughtExceptionCaptureCallback,
      setUncaughtExceptionCaptureCallback,
      loadEnvFile,
      sourceMapsEnabled,
      arch,
      argv,
      argv0,
      chdir,
      config,
      connected,
      constrainedMemory,
      availableMemory,
      cpuUsage,
      cwd,
      debugPort,
      dlopen,
      disconnect,
      emit,
      emitWarning,
      env,
      eventNames,
      execArgv,
      execPath,
      exit,
      finalization,
      features,
      getBuiltinModule,
      getActiveResourcesInfo,
      getMaxListeners,
      hrtime: hrtime3,
      kill,
      listeners,
      listenerCount,
      memoryUsage,
      nextTick,
      on,
      off,
      once,
      pid,
      platform,
      ppid,
      prependListener,
      prependOnceListener,
      rawListeners,
      release,
      removeAllListeners,
      removeListener,
      report,
      resourceUsage,
      setMaxListeners,
      setSourceMapsEnabled,
      stderr,
      stdin,
      stdout,
      title,
      throwDeprecation,
      traceDeprecation,
      umask,
      uptime,
      version,
      versions,
      // @ts-expect-error old API
      domain,
      initgroups,
      moduleLoadList,
      reallyExit,
      openStdin,
      assert,
      binding,
      send,
      exitCode,
      channel,
      getegid,
      geteuid,
      getgid,
      getgroups,
      getuid,
      setegid,
      seteuid,
      setgid,
      setgroups,
      setuid,
      permission,
      mainModule,
      _events,
      _eventsCount,
      _exiting,
      _maxListeners,
      _debugEnd,
      _debugProcess,
      _fatalException,
      _getActiveHandles,
      _getActiveRequests,
      _kill,
      _preload_modules,
      _rawDebug,
      _startProfilerIdleNotifier,
      _stopProfilerIdleNotifier,
      _tickCallback,
      _disconnect,
      _handleQueue,
      _pendingMessage,
      _channel,
      _send,
      _linkedBinding
    };
    process_default = _process;
  }
});

// node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
var init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process = __esm({
  "node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process"() {
    init_process2();
    globalThis.process = process_default;
  }
});

// node_modules/@stablelib/base64/lib/base64.js
var require_base64 = __commonJS({
  "node_modules/@stablelib/base64/lib/base64.js"(exports) {
    "use strict";
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = /* @__PURE__ */ __name(function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (b2.hasOwnProperty(p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      }, "extendStatics");
      return function(d, b) {
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        __name(__, "__");
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports, "__esModule", { value: true });
    var INVALID_BYTE = 256;
    var Coder = (
      /** @class */
      (function() {
        function Coder2(_paddingCharacter) {
          if (_paddingCharacter === void 0) {
            _paddingCharacter = "=";
          }
          this._paddingCharacter = _paddingCharacter;
        }
        __name(Coder2, "Coder");
        Coder2.prototype.encodedLength = function(length) {
          if (!this._paddingCharacter) {
            return (length * 8 + 5) / 6 | 0;
          }
          return (length + 2) / 3 * 4 | 0;
        };
        Coder2.prototype.encode = function(data) {
          var out = "";
          var i = 0;
          for (; i < data.length - 2; i += 3) {
            var c = data[i] << 16 | data[i + 1] << 8 | data[i + 2];
            out += this._encodeByte(c >>> 3 * 6 & 63);
            out += this._encodeByte(c >>> 2 * 6 & 63);
            out += this._encodeByte(c >>> 1 * 6 & 63);
            out += this._encodeByte(c >>> 0 * 6 & 63);
          }
          var left = data.length - i;
          if (left > 0) {
            var c = data[i] << 16 | (left === 2 ? data[i + 1] << 8 : 0);
            out += this._encodeByte(c >>> 3 * 6 & 63);
            out += this._encodeByte(c >>> 2 * 6 & 63);
            if (left === 2) {
              out += this._encodeByte(c >>> 1 * 6 & 63);
            } else {
              out += this._paddingCharacter || "";
            }
            out += this._paddingCharacter || "";
          }
          return out;
        };
        Coder2.prototype.maxDecodedLength = function(length) {
          if (!this._paddingCharacter) {
            return (length * 6 + 7) / 8 | 0;
          }
          return length / 4 * 3 | 0;
        };
        Coder2.prototype.decodedLength = function(s) {
          return this.maxDecodedLength(s.length - this._getPaddingLength(s));
        };
        Coder2.prototype.decode = function(s) {
          if (s.length === 0) {
            return new Uint8Array(0);
          }
          var paddingLength = this._getPaddingLength(s);
          var length = s.length - paddingLength;
          var out = new Uint8Array(this.maxDecodedLength(length));
          var op = 0;
          var i = 0;
          var haveBad = 0;
          var v0 = 0, v1 = 0, v2 = 0, v3 = 0;
          for (; i < length - 4; i += 4) {
            v0 = this._decodeChar(s.charCodeAt(i + 0));
            v1 = this._decodeChar(s.charCodeAt(i + 1));
            v2 = this._decodeChar(s.charCodeAt(i + 2));
            v3 = this._decodeChar(s.charCodeAt(i + 3));
            out[op++] = v0 << 2 | v1 >>> 4;
            out[op++] = v1 << 4 | v2 >>> 2;
            out[op++] = v2 << 6 | v3;
            haveBad |= v0 & INVALID_BYTE;
            haveBad |= v1 & INVALID_BYTE;
            haveBad |= v2 & INVALID_BYTE;
            haveBad |= v3 & INVALID_BYTE;
          }
          if (i < length - 1) {
            v0 = this._decodeChar(s.charCodeAt(i));
            v1 = this._decodeChar(s.charCodeAt(i + 1));
            out[op++] = v0 << 2 | v1 >>> 4;
            haveBad |= v0 & INVALID_BYTE;
            haveBad |= v1 & INVALID_BYTE;
          }
          if (i < length - 2) {
            v2 = this._decodeChar(s.charCodeAt(i + 2));
            out[op++] = v1 << 4 | v2 >>> 2;
            haveBad |= v2 & INVALID_BYTE;
          }
          if (i < length - 3) {
            v3 = this._decodeChar(s.charCodeAt(i + 3));
            out[op++] = v2 << 6 | v3;
            haveBad |= v3 & INVALID_BYTE;
          }
          if (haveBad !== 0) {
            throw new Error("Base64Coder: incorrect characters for decoding");
          }
          return out;
        };
        Coder2.prototype._encodeByte = function(b) {
          var result = b;
          result += 65;
          result += 25 - b >>> 8 & 0 - 65 - 26 + 97;
          result += 51 - b >>> 8 & 26 - 97 - 52 + 48;
          result += 61 - b >>> 8 & 52 - 48 - 62 + 43;
          result += 62 - b >>> 8 & 62 - 43 - 63 + 47;
          return String.fromCharCode(result);
        };
        Coder2.prototype._decodeChar = function(c) {
          var result = INVALID_BYTE;
          result += (42 - c & c - 44) >>> 8 & -INVALID_BYTE + c - 43 + 62;
          result += (46 - c & c - 48) >>> 8 & -INVALID_BYTE + c - 47 + 63;
          result += (47 - c & c - 58) >>> 8 & -INVALID_BYTE + c - 48 + 52;
          result += (64 - c & c - 91) >>> 8 & -INVALID_BYTE + c - 65 + 0;
          result += (96 - c & c - 123) >>> 8 & -INVALID_BYTE + c - 97 + 26;
          return result;
        };
        Coder2.prototype._getPaddingLength = function(s) {
          var paddingLength = 0;
          if (this._paddingCharacter) {
            for (var i = s.length - 1; i >= 0; i--) {
              if (s[i] !== this._paddingCharacter) {
                break;
              }
              paddingLength++;
            }
            if (s.length < 4 || paddingLength > 2) {
              throw new Error("Base64Coder: incorrect padding");
            }
          }
          return paddingLength;
        };
        return Coder2;
      })()
    );
    exports.Coder = Coder;
    var stdCoder = new Coder();
    function encode(data) {
      return stdCoder.encode(data);
    }
    __name(encode, "encode");
    exports.encode = encode;
    function decode3(s) {
      return stdCoder.decode(s);
    }
    __name(decode3, "decode");
    exports.decode = decode3;
    var URLSafeCoder = (
      /** @class */
      (function(_super) {
        __extends(URLSafeCoder2, _super);
        function URLSafeCoder2() {
          return _super !== null && _super.apply(this, arguments) || this;
        }
        __name(URLSafeCoder2, "URLSafeCoder");
        URLSafeCoder2.prototype._encodeByte = function(b) {
          var result = b;
          result += 65;
          result += 25 - b >>> 8 & 0 - 65 - 26 + 97;
          result += 51 - b >>> 8 & 26 - 97 - 52 + 48;
          result += 61 - b >>> 8 & 52 - 48 - 62 + 45;
          result += 62 - b >>> 8 & 62 - 45 - 63 + 95;
          return String.fromCharCode(result);
        };
        URLSafeCoder2.prototype._decodeChar = function(c) {
          var result = INVALID_BYTE;
          result += (44 - c & c - 46) >>> 8 & -INVALID_BYTE + c - 45 + 62;
          result += (94 - c & c - 96) >>> 8 & -INVALID_BYTE + c - 95 + 63;
          result += (47 - c & c - 58) >>> 8 & -INVALID_BYTE + c - 48 + 52;
          result += (64 - c & c - 91) >>> 8 & -INVALID_BYTE + c - 65 + 0;
          result += (96 - c & c - 123) >>> 8 & -INVALID_BYTE + c - 97 + 26;
          return result;
        };
        return URLSafeCoder2;
      })(Coder)
    );
    exports.URLSafeCoder = URLSafeCoder;
    var urlSafeCoder = new URLSafeCoder();
    function encodeURLSafe(data) {
      return urlSafeCoder.encode(data);
    }
    __name(encodeURLSafe, "encodeURLSafe");
    exports.encodeURLSafe = encodeURLSafe;
    function decodeURLSafe(s) {
      return urlSafeCoder.decode(s);
    }
    __name(decodeURLSafe, "decodeURLSafe");
    exports.decodeURLSafe = decodeURLSafe;
    exports.encodedLength = function(length) {
      return stdCoder.encodedLength(length);
    };
    exports.maxDecodedLength = function(length) {
      return stdCoder.maxDecodedLength(length);
    };
    exports.decodedLength = function(s) {
      return stdCoder.decodedLength(s);
    };
  }
});

// node_modules/fast-sha256/sha256.js
var require_sha256 = __commonJS({
  "node_modules/fast-sha256/sha256.js"(exports, module) {
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    (function(root, factory) {
      var exports2 = {};
      factory(exports2);
      var sha2563 = exports2["default"];
      for (var k in exports2) {
        sha2563[k] = exports2[k];
      }
      if (typeof module === "object" && typeof module.exports === "object") {
        module.exports = sha2563;
      } else if (typeof define === "function" && define.amd) {
        define(function() {
          return sha2563;
        });
      } else {
        root.sha256 = sha2563;
      }
    })(exports, function(exports2) {
      "use strict";
      exports2.__esModule = true;
      exports2.digestLength = 32;
      exports2.blockSize = 64;
      var K = new Uint32Array([
        1116352408,
        1899447441,
        3049323471,
        3921009573,
        961987163,
        1508970993,
        2453635748,
        2870763221,
        3624381080,
        310598401,
        607225278,
        1426881987,
        1925078388,
        2162078206,
        2614888103,
        3248222580,
        3835390401,
        4022224774,
        264347078,
        604807628,
        770255983,
        1249150122,
        1555081692,
        1996064986,
        2554220882,
        2821834349,
        2952996808,
        3210313671,
        3336571891,
        3584528711,
        113926993,
        338241895,
        666307205,
        773529912,
        1294757372,
        1396182291,
        1695183700,
        1986661051,
        2177026350,
        2456956037,
        2730485921,
        2820302411,
        3259730800,
        3345764771,
        3516065817,
        3600352804,
        4094571909,
        275423344,
        430227734,
        506948616,
        659060556,
        883997877,
        958139571,
        1322822218,
        1537002063,
        1747873779,
        1955562222,
        2024104815,
        2227730452,
        2361852424,
        2428436474,
        2756734187,
        3204031479,
        3329325298
      ]);
      function hashBlocks(w, v, p, pos, len) {
        var a, b, c, d, e, f, g, h, u, i, j, t1, t2;
        while (len >= 64) {
          a = v[0];
          b = v[1];
          c = v[2];
          d = v[3];
          e = v[4];
          f = v[5];
          g = v[6];
          h = v[7];
          for (i = 0; i < 16; i++) {
            j = pos + i * 4;
            w[i] = (p[j] & 255) << 24 | (p[j + 1] & 255) << 16 | (p[j + 2] & 255) << 8 | p[j + 3] & 255;
          }
          for (i = 16; i < 64; i++) {
            u = w[i - 2];
            t1 = (u >>> 17 | u << 32 - 17) ^ (u >>> 19 | u << 32 - 19) ^ u >>> 10;
            u = w[i - 15];
            t2 = (u >>> 7 | u << 32 - 7) ^ (u >>> 18 | u << 32 - 18) ^ u >>> 3;
            w[i] = (t1 + w[i - 7] | 0) + (t2 + w[i - 16] | 0);
          }
          for (i = 0; i < 64; i++) {
            t1 = (((e >>> 6 | e << 32 - 6) ^ (e >>> 11 | e << 32 - 11) ^ (e >>> 25 | e << 32 - 25)) + (e & f ^ ~e & g) | 0) + (h + (K[i] + w[i] | 0) | 0) | 0;
            t2 = ((a >>> 2 | a << 32 - 2) ^ (a >>> 13 | a << 32 - 13) ^ (a >>> 22 | a << 32 - 22)) + (a & b ^ a & c ^ b & c) | 0;
            h = g;
            g = f;
            f = e;
            e = d + t1 | 0;
            d = c;
            c = b;
            b = a;
            a = t1 + t2 | 0;
          }
          v[0] += a;
          v[1] += b;
          v[2] += c;
          v[3] += d;
          v[4] += e;
          v[5] += f;
          v[6] += g;
          v[7] += h;
          pos += 64;
          len -= 64;
        }
        return pos;
      }
      __name(hashBlocks, "hashBlocks");
      var Hash = (
        /** @class */
        (function() {
          function Hash2() {
            this.digestLength = exports2.digestLength;
            this.blockSize = exports2.blockSize;
            this.state = new Int32Array(8);
            this.temp = new Int32Array(64);
            this.buffer = new Uint8Array(128);
            this.bufferLength = 0;
            this.bytesHashed = 0;
            this.finished = false;
            this.reset();
          }
          __name(Hash2, "Hash");
          Hash2.prototype.reset = function() {
            this.state[0] = 1779033703;
            this.state[1] = 3144134277;
            this.state[2] = 1013904242;
            this.state[3] = 2773480762;
            this.state[4] = 1359893119;
            this.state[5] = 2600822924;
            this.state[6] = 528734635;
            this.state[7] = 1541459225;
            this.bufferLength = 0;
            this.bytesHashed = 0;
            this.finished = false;
            return this;
          };
          Hash2.prototype.clean = function() {
            for (var i = 0; i < this.buffer.length; i++) {
              this.buffer[i] = 0;
            }
            for (var i = 0; i < this.temp.length; i++) {
              this.temp[i] = 0;
            }
            this.reset();
          };
          Hash2.prototype.update = function(data, dataLength) {
            if (dataLength === void 0) {
              dataLength = data.length;
            }
            if (this.finished) {
              throw new Error("SHA256: can't update because hash was finished.");
            }
            var dataPos = 0;
            this.bytesHashed += dataLength;
            if (this.bufferLength > 0) {
              while (this.bufferLength < 64 && dataLength > 0) {
                this.buffer[this.bufferLength++] = data[dataPos++];
                dataLength--;
              }
              if (this.bufferLength === 64) {
                hashBlocks(this.temp, this.state, this.buffer, 0, 64);
                this.bufferLength = 0;
              }
            }
            if (dataLength >= 64) {
              dataPos = hashBlocks(this.temp, this.state, data, dataPos, dataLength);
              dataLength %= 64;
            }
            while (dataLength > 0) {
              this.buffer[this.bufferLength++] = data[dataPos++];
              dataLength--;
            }
            return this;
          };
          Hash2.prototype.finish = function(out) {
            if (!this.finished) {
              var bytesHashed = this.bytesHashed;
              var left = this.bufferLength;
              var bitLenHi = bytesHashed / 536870912 | 0;
              var bitLenLo = bytesHashed << 3;
              var padLength = bytesHashed % 64 < 56 ? 64 : 128;
              this.buffer[left] = 128;
              for (var i = left + 1; i < padLength - 8; i++) {
                this.buffer[i] = 0;
              }
              this.buffer[padLength - 8] = bitLenHi >>> 24 & 255;
              this.buffer[padLength - 7] = bitLenHi >>> 16 & 255;
              this.buffer[padLength - 6] = bitLenHi >>> 8 & 255;
              this.buffer[padLength - 5] = bitLenHi >>> 0 & 255;
              this.buffer[padLength - 4] = bitLenLo >>> 24 & 255;
              this.buffer[padLength - 3] = bitLenLo >>> 16 & 255;
              this.buffer[padLength - 2] = bitLenLo >>> 8 & 255;
              this.buffer[padLength - 1] = bitLenLo >>> 0 & 255;
              hashBlocks(this.temp, this.state, this.buffer, 0, padLength);
              this.finished = true;
            }
            for (var i = 0; i < 8; i++) {
              out[i * 4 + 0] = this.state[i] >>> 24 & 255;
              out[i * 4 + 1] = this.state[i] >>> 16 & 255;
              out[i * 4 + 2] = this.state[i] >>> 8 & 255;
              out[i * 4 + 3] = this.state[i] >>> 0 & 255;
            }
            return this;
          };
          Hash2.prototype.digest = function() {
            var out = new Uint8Array(this.digestLength);
            this.finish(out);
            return out;
          };
          Hash2.prototype._saveState = function(out) {
            for (var i = 0; i < this.state.length; i++) {
              out[i] = this.state[i];
            }
          };
          Hash2.prototype._restoreState = function(from, bytesHashed) {
            for (var i = 0; i < this.state.length; i++) {
              this.state[i] = from[i];
            }
            this.bytesHashed = bytesHashed;
            this.finished = false;
            this.bufferLength = 0;
          };
          return Hash2;
        })()
      );
      exports2.Hash = Hash;
      var HMAC = (
        /** @class */
        (function() {
          function HMAC2(key) {
            this.inner = new Hash();
            this.outer = new Hash();
            this.blockSize = this.inner.blockSize;
            this.digestLength = this.inner.digestLength;
            var pad = new Uint8Array(this.blockSize);
            if (key.length > this.blockSize) {
              new Hash().update(key).finish(pad).clean();
            } else {
              for (var i = 0; i < key.length; i++) {
                pad[i] = key[i];
              }
            }
            for (var i = 0; i < pad.length; i++) {
              pad[i] ^= 54;
            }
            this.inner.update(pad);
            for (var i = 0; i < pad.length; i++) {
              pad[i] ^= 54 ^ 92;
            }
            this.outer.update(pad);
            this.istate = new Uint32Array(8);
            this.ostate = new Uint32Array(8);
            this.inner._saveState(this.istate);
            this.outer._saveState(this.ostate);
            for (var i = 0; i < pad.length; i++) {
              pad[i] = 0;
            }
          }
          __name(HMAC2, "HMAC");
          HMAC2.prototype.reset = function() {
            this.inner._restoreState(this.istate, this.inner.blockSize);
            this.outer._restoreState(this.ostate, this.outer.blockSize);
            return this;
          };
          HMAC2.prototype.clean = function() {
            for (var i = 0; i < this.istate.length; i++) {
              this.ostate[i] = this.istate[i] = 0;
            }
            this.inner.clean();
            this.outer.clean();
          };
          HMAC2.prototype.update = function(data) {
            this.inner.update(data);
            return this;
          };
          HMAC2.prototype.finish = function(out) {
            if (this.outer.finished) {
              this.outer.finish(out);
            } else {
              this.inner.finish(out);
              this.outer.update(out, this.digestLength).finish(out);
            }
            return this;
          };
          HMAC2.prototype.digest = function() {
            var out = new Uint8Array(this.digestLength);
            this.finish(out);
            return out;
          };
          return HMAC2;
        })()
      );
      exports2.HMAC = HMAC;
      function hash2(data) {
        var h = new Hash().update(data);
        var digest = h.digest();
        h.clean();
        return digest;
      }
      __name(hash2, "hash");
      exports2.hash = hash2;
      exports2["default"] = hash2;
      function hmac2(key, data) {
        var h = new HMAC(key).update(data);
        var digest = h.digest();
        h.clean();
        return digest;
      }
      __name(hmac2, "hmac");
      exports2.hmac = hmac2;
      function fillBuffer(buffer, hmac3, info, counter) {
        var num = counter[0];
        if (num === 0) {
          throw new Error("hkdf: cannot expand more");
        }
        hmac3.reset();
        if (num > 1) {
          hmac3.update(buffer);
        }
        if (info) {
          hmac3.update(info);
        }
        hmac3.update(counter);
        hmac3.finish(buffer);
        counter[0]++;
      }
      __name(fillBuffer, "fillBuffer");
      var hkdfSalt = new Uint8Array(exports2.digestLength);
      function hkdf(key, salt, info, length) {
        if (salt === void 0) {
          salt = hkdfSalt;
        }
        if (length === void 0) {
          length = 32;
        }
        var counter = new Uint8Array([1]);
        var okm = hmac2(salt, key);
        var hmac_ = new HMAC(okm);
        var buffer = new Uint8Array(hmac_.digestLength);
        var bufpos = buffer.length;
        var out = new Uint8Array(length);
        for (var i = 0; i < length; i++) {
          if (bufpos === buffer.length) {
            fillBuffer(buffer, hmac_, info, counter);
            bufpos = 0;
          }
          out[i] = buffer[bufpos++];
        }
        hmac_.clean();
        buffer.fill(0);
        counter.fill(0);
        return out;
      }
      __name(hkdf, "hkdf");
      exports2.hkdf = hkdf;
      function pbkdf2(password, salt, iterations, dkLen) {
        var prf = new HMAC(password);
        var len = prf.digestLength;
        var ctr = new Uint8Array(4);
        var t = new Uint8Array(len);
        var u = new Uint8Array(len);
        var dk = new Uint8Array(dkLen);
        for (var i = 0; i * len < dkLen; i++) {
          var c = i + 1;
          ctr[0] = c >>> 24 & 255;
          ctr[1] = c >>> 16 & 255;
          ctr[2] = c >>> 8 & 255;
          ctr[3] = c >>> 0 & 255;
          prf.reset();
          prf.update(salt);
          prf.update(ctr);
          prf.finish(u);
          for (var j = 0; j < len; j++) {
            t[j] = u[j];
          }
          for (var j = 2; j <= iterations; j++) {
            prf.reset();
            prf.update(u).finish(u);
            for (var k = 0; k < len; k++) {
              t[k] ^= u[k];
            }
          }
          for (var j = 0; j < len && i * len + j < dkLen; j++) {
            dk[i * len + j] = t[j];
          }
        }
        for (var i = 0; i < len; i++) {
          t[i] = u[i] = 0;
        }
        for (var i = 0; i < 4; i++) {
          ctr[i] = 0;
        }
        prf.clean();
        return dk;
      }
      __name(pbkdf2, "pbkdf2");
      exports2.pbkdf2 = pbkdf2;
    });
  }
});

// node_modules/standardwebhooks/dist/timing_safe_equal.js
var require_timing_safe_equal = __commonJS({
  "node_modules/standardwebhooks/dist/timing_safe_equal.js"(exports) {
    "use strict";
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.timingSafeEqual = timingSafeEqual2;
    function assert2(expr, msg = "") {
      if (!expr) {
        throw new Error(msg);
      }
    }
    __name(assert2, "assert");
    function timingSafeEqual2(a, b) {
      if (a.byteLength !== b.byteLength) {
        return false;
      }
      if (!(a instanceof DataView)) {
        a = new DataView(ArrayBuffer.isView(a) ? a.buffer : a);
      }
      if (!(b instanceof DataView)) {
        b = new DataView(ArrayBuffer.isView(b) ? b.buffer : b);
      }
      assert2(a instanceof DataView);
      assert2(b instanceof DataView);
      const length = a.byteLength;
      let out = 0;
      let i = -1;
      while (++i < length) {
        out |= a.getUint8(i) ^ b.getUint8(i);
      }
      return out === 0;
    }
    __name(timingSafeEqual2, "timingSafeEqual");
  }
});

// node_modules/standardwebhooks/dist/index.js
var require_dist = __commonJS({
  "node_modules/standardwebhooks/dist/index.js"(exports) {
    "use strict";
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_performance2();
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Webhook = exports.WebhookVerificationError = void 0;
    var base64 = require_base64();
    var sha2563 = require_sha256();
    var timing_safe_equal_1 = require_timing_safe_equal();
    var WEBHOOK_TOLERANCE_IN_SECONDS = 5 * 60;
    var ExtendableError = class _ExtendableError extends Error {
      static {
        __name(this, "ExtendableError");
      }
      constructor(message) {
        super(message);
        Object.setPrototypeOf(this, _ExtendableError.prototype);
        this.name = "ExtendableError";
        this.stack = new Error(message).stack;
      }
    };
    var WebhookVerificationError = class _WebhookVerificationError extends ExtendableError {
      static {
        __name(this, "WebhookVerificationError");
      }
      constructor(message) {
        super(message);
        Object.setPrototypeOf(this, _WebhookVerificationError.prototype);
        this.name = "WebhookVerificationError";
      }
    };
    exports.WebhookVerificationError = WebhookVerificationError;
    var Webhook2 = class _Webhook {
      static {
        __name(this, "Webhook");
      }
      constructor(secret, options) {
        if ((options === null || options === void 0 ? void 0 : options.format) === "raw") {
          if (secret instanceof Uint8Array) {
            this.key = secret;
          } else {
            this.key = Uint8Array.from(secret, (c) => c.charCodeAt(0));
          }
        } else {
          if (typeof secret !== "string") {
            throw new Error("Expected secret to be of type string");
          }
          if (secret.startsWith(_Webhook.prefix)) {
            secret = secret.substring(_Webhook.prefix.length);
          }
          this.key = base64.decode(secret);
        }
        if (this.key.length === 0) {
          throw new Error("Secret can't be empty.");
        }
      }
      verify(payload, headers, options) {
        var _a;
        const jsonParse = (_a = options === null || options === void 0 ? void 0 : options.jsonParse) !== null && _a !== void 0 ? _a : true;
        const normalizedHeaders = {};
        for (const key of Object.keys(headers)) {
          normalizedHeaders[key.toLowerCase()] = headers[key];
        }
        const msgId = normalizedHeaders["webhook-id"];
        const msgSignature = normalizedHeaders["webhook-signature"];
        const msgTimestamp = normalizedHeaders["webhook-timestamp"];
        if (!msgSignature || !msgId || !msgTimestamp) {
          throw new WebhookVerificationError("Missing required headers");
        }
        const timestamp = this.verifyTimestamp(msgTimestamp);
        const computedSignature = this.sign(msgId, timestamp, payload);
        const expectedSignature = computedSignature.split(",")[1];
        const passedSignatures = msgSignature.split(" ");
        const encoder4 = new globalThis.TextEncoder();
        for (const versionedSignature of passedSignatures) {
          const [version3, signature] = versionedSignature.split(",");
          if (version3 !== "v1") {
            continue;
          }
          if ((0, timing_safe_equal_1.timingSafeEqual)(encoder4.encode(signature), encoder4.encode(expectedSignature))) {
            const payloadString = payload.toString();
            if (payloadString === "") {
              return void 0;
            }
            if (jsonParse) {
              return JSON.parse(payloadString);
            } else {
              return void 0;
            }
          }
        }
        throw new WebhookVerificationError("No matching signature found");
      }
      sign(msgId, timestamp, payload) {
        if (typeof payload === "string") {
        } else if (payload.constructor.name === "Buffer") {
          payload = payload.toString();
        } else {
          throw new Error("Expected payload to be of type string or Buffer.");
        }
        const encoder4 = new TextEncoder();
        const timestampNumber = Math.floor(timestamp.getTime() / 1e3);
        const toSign = encoder4.encode(`${msgId}.${timestampNumber}.${payload}`);
        const expectedSignature = base64.encode(sha2563.hmac(this.key, toSign));
        return `v1,${expectedSignature}`;
      }
      verifyTimestamp(timestampHeader) {
        const now = Math.floor(Date.now() / 1e3);
        const timestamp = parseInt(timestampHeader, 10);
        if (Number.isNaN(timestamp)) {
          throw new WebhookVerificationError("Invalid Signature Headers");
        }
        if (now - timestamp > WEBHOOK_TOLERANCE_IN_SECONDS) {
          throw new WebhookVerificationError("Message timestamp too old");
        }
        if (timestamp > now + WEBHOOK_TOLERANCE_IN_SECONDS) {
          throw new WebhookVerificationError("Message timestamp too new");
        }
        return new Date(timestamp * 1e3);
      }
    };
    exports.Webhook = Webhook2;
    Webhook2.prefix = "whsec_";
  }
});

// src/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// src/contribution-rate-limit.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
import { isIP } from "node:net";
var userPaths = /* @__PURE__ */ new Set(["/api/bank-contributions", "/api/bank-contributions/append", "/api/bank-contributions/cancel", "/api/feedback", "/api/feedback/cancel"]);
var jobPaths = /* @__PURE__ */ new Set(["/api/bank-contribution-jobs", "/api/feedback-jobs"]);
function contributionRateScope(path, method) {
  if (method === "OPTIONS") return null;
  if (userPaths.has(path)) return "user";
  if (jobPaths.has(path)) return "jobs";
  return null;
}
__name(contributionRateScope, "contributionRateScope");
function isFeedbackPath(c) {
  try {
    const raw2 = c?.req?.path || (c?.req?.url ? new URL(c.req.url).pathname : "");
    return raw2 === "/api/feedback" || raw2.startsWith("/api/feedback/");
  } catch {
    return false;
  }
}
__name(isFeedbackPath, "isFeedbackPath");
async function checkLimit(c, binding2, key) {
  const feedback = isFeedbackPath(c);
  try {
    const limiter = c.env?.[binding2];
    if (typeof limiter?.limit !== "function") throw Error("missing rate limit binding");
    const result = await limiter.limit({ key });
    if (typeof result?.success !== "boolean") throw Error("invalid rate limit response");
    if (result.success) return null;
    c.header("Cache-Control", "no-store");
    c.header("Retry-After", "60");
    return c.json({ error: feedback ? "\u63D0\u4EA4\u53CD\u9988\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7EA6 1 \u5206\u949F\u540E\u91CD\u8BD5\u3002" : "\u9898\u5E93\u6295\u7A3F\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7EA6 1 \u5206\u949F\u540E\u91CD\u8BD5\u3002", code: feedback ? "FEEDBACK_RATE_LIMITED" : "CONTRIBUTION_RATE_LIMITED", retryAfter: 60 }, 429);
  } catch {
    c.header("Cache-Control", "no-store");
    c.header("Retry-After", "60");
    return c.json({ error: feedback ? "\u53CD\u9988\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" : "\u9898\u5E93\u6295\u7A3F\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", code: feedback ? "FEEDBACK_RATE_LIMIT_UNAVAILABLE" : "CONTRIBUTION_RATE_LIMIT_UNAVAILABLE", retryAfter: 60 }, 503);
  }
}
__name(checkLimit, "checkLimit");
async function checkContributionIp(c, scope) {
  if (!scope) return null;
  const ip = String(c.req.header("CF-Connecting-IP") || "").trim();
  return checkLimit(c, "QBANK_CONTRIBUTION_IP_LIMIT", "qbank:" + scope + ":" + (isIP(ip) ? ip.toLowerCase() : "unknown"));
}
__name(checkContributionIp, "checkContributionIp");
async function checkContributionUser(c, scope, userId2) {
  if (scope !== "user") return null;
  if (!Number.isSafeInteger(userId2) || userId2 <= 0) {
    c.header("Cache-Control", "no-store");
    return c.json({ error: "\u767B\u5F55\u72B6\u6001\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
  }
  return checkLimit(c, "QBANK_CONTRIBUTION_USER_LIMIT", "qbank:user:" + userId2);
}
__name(checkContributionUser, "checkContributionUser");

// ../hfut-quiz_cf/src/utils/supplementIds.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var LEGACY_TARGETS = ["innovation", "maogai", "hgdmy-maogai", "english-culture", "cultural-relics", "microfilm", "hgdmy-sizheng", "hgdmy-mayuan", "hgdmy-jingang", "hgdmy-xigai", "hgdmy-xingce", "hgdmy-gongtongti", "cql-hanzi", "cql-career", "cql-sociology"];
var isContributionTarget = /* @__PURE__ */ __name((s) => typeof s === "string" && (LEGACY_TARGETS.includes(s) || /^community-[a-f0-9]{32}$/.test(s)), "isContributionTarget");
var supplementSubject = /* @__PURE__ */ __name((id) => {
  const m = typeof id === "string" && id.match(/^SUP-([a-z0-9-]+)-([a-f0-9]{32})-Q([1-9]\d*)$/);
  return m && isContributionTarget(m[1]) ? m[1] : null;
}, "supplementSubject");
var supplementBelongs = /* @__PURE__ */ __name((subject, id) => !!subject && supplementSubject(id) === subject, "supplementBelongs");

// src/bank-contributions.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// src/contribution-dispatch.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var WORKFLOW_BASE = "https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/";
var pause = /* @__PURE__ */ __name((ms) => new Promise((resolve) => setTimeout(resolve, ms)), "pause");
var header = /* @__PURE__ */ __name((r, name) => r.headers?.get?.(name) ?? null, "header");
function classify(r) {
  const status = r.status, retryAfter = header(r, "retry-after");
  if (status >= 300 && status < 400) return { reason: "redirect_rejected", retryable: false };
  if (status === 429 || status === 403 && (retryAfter !== null || header(r, "x-ratelimit-remaining") === "0")) return { reason: "rate_limited", retryable: true, retryAfter, reset: header(r, "x-ratelimit-reset") };
  if (status === 401) return { reason: "invalid_credentials", retryable: false };
  if (status === 403) return { reason: "forbidden", retryable: false };
  if (status === 404) return { reason: "workflow_or_access_not_found", retryable: false };
  if (status === 408 || status >= 500) return { reason: "upstream_unavailable", retryable: true };
  return { reason: "request_rejected", retryable: false };
}
__name(classify, "classify");
function retryDelay(failure, attempt, now) {
  const fallback = Math.min(500 * 2 ** (attempt - 1), 3e3);
  if (failure.retryAfter != null) {
    const numeric = Number(failure.retryAfter);
    const delay = Number.isFinite(numeric) ? numeric * 1e3 : Date.parse(failure.retryAfter) - now;
    return Number.isFinite(delay) ? Math.max(fallback, delay) : Infinity;
  }
  if (failure.reset && Number.isFinite(Number(failure.reset))) return Math.max(fallback, Number(failure.reset) * 1e3 - now);
  return failure.reason === "rate_limited" ? Infinity : fallback;
}
__name(retryDelay, "retryDelay");
async function dispatchWorkflow(env2, workflowFile, logTag, fetcher = (url2, options) => globalThis.fetch(url2, options), { sleep = pause, now = Date.now, logger = console } = {}) {
  const endpoint = WORKFLOW_BASE + workflowFile + "/dispatches";
  const token = env2?.QBANK_CONTRIBUTION_DISPATCH_TOKEN;
  const log = /* @__PURE__ */ __name((reason, attempt, status = null, details = {}) => logger.warn("[" + logTag + "] workflow dispatch", { reason, attempt, status, ...details }), "log");
  if (typeof token !== "string" || !token.trim()) {
    log("missing_token", 0);
    return "manual";
  }
  const deadline = now() + 12e3;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const remaining = deadline - now();
    if (remaining <= 0) break;
    let failure, status = null, details = {};
    try {
      const r = await fetcher(endpoint, {
        // Older Workers reject redirect:'error' before sending any request. Never follow a redirect carrying the PAT.
        method: "POST",
        redirect: "manual",
        signal: AbortSignal.timeout(Math.max(1, Math.min(5e3, Math.floor(remaining)))),
        headers: { Authorization: "Bearer " + token.trim(), Accept: "application/vnd.github+json", "Content-Type": "application/json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Qbank-contribution-dispatch" },
        body: JSON.stringify({ ref: "main" })
      });
      if (r.ok) return "requested";
      status = r.status;
      failure = classify(r);
    } catch (error) {
      const errorName = typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,31}$/.test(error.name) ? error.name : "Error";
      const causeCode = typeof error?.cause?.code === "string" && /^[A-Z0-9_]{1,32}$/.test(error.cause.code) ? error.cause.code : null;
      failure = { reason: errorName === "TimeoutError" || errorName === "AbortError" ? "timeout" : "network_error", retryable: true };
      details = { errorName, ...causeCode ? { causeCode } : {} };
    }
    log(failure.reason, attempt, status, details);
    if (!failure.retryable || attempt === 5) break;
    const delay = retryDelay(failure, attempt, now());
    if (!Number.isFinite(delay) || delay > 3e3 || now() + delay >= deadline) break;
    await sleep(delay);
  }
  return "manual";
}
__name(dispatchWorkflow, "dispatchWorkflow");
function dispatchBankContribution(env2, fetcher, options) {
  return dispatchWorkflow(env2, "bank-contributions.yml", "bank-contributions", fetcher, options);
}
__name(dispatchBankContribution, "dispatchBankContribution");
function dispatchSiteFeedback(env2, fetcher, options) {
  return dispatchWorkflow(env2, "site-feedback.yml", "site-feedback", fetcher, options);
}
__name(dispatchSiteFeedback, "dispatchSiteFeedback");

// src/community-registry.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// ../hfut-quiz_cf/src/config/community-banks.json
var community_banks_default = [
  {
    id: "community-255440ba8b6249f6b30c9bd1c885b5bc",
    name: "\u601D\u60F3\u9053\u5FB7\u4E0E\u6CD5\u6CBB",
    shortName: "\u601D\u60F3\u9053\u5FB7\u4E0E\u6CD5\u6CBB",
    category: "\u601D\u60F3\u653F\u6CBB",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 988 \u9053\u9898",
    file: "community-255440ba8b6249f6b30c9bd1c885b5bc.json",
    questionCount: 988,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "Junpgle",
    source: "\u5B66\u4E60\u901A\u9898\u5E93 \xB7 \u601D\u60F3\u9053\u5FB7\u4E0E\u6CD5\u6CBB 2024\u81EA\u6D4B",
    license: "\u540C\u610F",
    schemaVersion: 1
  },
  {
    id: "community-e4bcc98ec80a40379c52b4620faa08df",
    name: "\u5F62\u52BF\u4E0E\u653F\u7B56 5",
    shortName: "\u5F62\u52BF\u4E0E\u653F\u7B56 5",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 798 \u9053\u9898",
    file: "community-e4bcc98ec80a40379c52b4620faa08df.json",
    questionCount: 798,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "Junpgle",
    source: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 \u5F62\u52BF\u4E0E\u653F\u7B56 \xB7 2026\u79CB",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-77c180942b2e45c29e217715a133685e",
    name: "\u62BD\u8C61\u827A\u672F\u5B66",
    shortName: "\u62BD\u8C61\u827A\u672F\u5B66",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 447 \u9053\u9898",
    file: "community-77c180942b2e45c29e217715a133685e.json",
    questionCount: 447,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "newma",
    source: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 \u62BD\u8C61\u827A\u672F\u5B66",
    license: "\u65E0\u8BF4\u660E",
    schemaVersion: 1
  },
  {
    id: "community-155b151edb752fe7c9824a8ee154d89b",
    name: "\u6570\u5B57\u5F71\u89C6\u7F16\u5BFC\u4E0E\u5236\u4F5C",
    shortName: "\u6570\u5B57\u5F71\u89C6\u7F16\u5BFC\u4E0E\u5236\u4F5C",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 495 \u9053\u9898",
    file: "community-155b151edb752fe7c9824a8ee154d89b.json",
    questionCount: 495,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "suiwint",
    source: "\u5B66\u4E60\u901A",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-7b3b964324dc482994d854e41bba094d",
    name: "\u6F2B\u753B\u827A\u672F\u6B23\u8D4F\u4E0E\u521B\u4F5C",
    shortName: "\u6F2B\u753B\u827A\u672F\u6B23\u8D4F\u4E0E\u521B\u4F5C",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 344 \u9053\u9898",
    file: "community-7b3b964324dc482994d854e41bba094d.json",
    questionCount: 344,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "\u8F7B\u7FBD",
    source: "\u5B66\u4E60\u901A\u6155\u8BFE",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-987df2f3acbf3f0aa306c396847533ec",
    name: "\u5730\u5B66\u666F\u89C2\u63A2\u79D8\xB7\u5BA1\u7F8E\xB7\u6587\u5316",
    shortName: "\u5730\u5B66\u666F\u89C2\u63A2\u79D8",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 338 \u9053\u9898",
    file: "community-987df2f3acbf3f0aa306c396847533ec.json",
    questionCount: 338,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 2,
        name: "\u5730\u5B66\u666F\u89C2\u53CA\u5176\u7C7B\u578B"
      },
      {
        id: 3,
        name: "\u5CA9\u6EB6\u6D1E\u7A74\u7F8E\u4E4B\u81EA\u7136\u521B\u610F"
      },
      {
        id: 4,
        name: "\u8D64\u58C1\u4E39\u5D16\u7684\u79D8\u5BC6"
      },
      {
        id: 5,
        name: "\u81EA\u7136\u7F8E\u4E4B\u98DE\u817E\u7011\u5E03"
      },
      {
        id: 6,
        name: "\u5730\u9707\u4E0E\u706B\u5C71\u7684\u9988\u8D60"
      },
      {
        id: 7,
        name: "\u795E\u97F5\u6E56\u6CCA"
      },
      {
        id: 8,
        name: "\u81EA\u7136\u7F8E\u4E4B\u6C69\u6C69\u6CC9\u6C34"
      },
      {
        id: 9,
        name: "\u5CF0\u5CE6\u4E09\u7F8E"
      },
      {
        id: 10,
        name: "\u4EBA\u5C71\u5171\u751F\u7684\u6587\u5316\u4F20\u627F"
      },
      {
        id: 11,
        name: "\u5730\u5B66\u666F\u89C2\u8D4F\u6790\u4E4B\u5929\u65F6\u5730\u5229\u4EBA\u548C"
      },
      {
        id: 12,
        name: "\u81EA\u7136\u7F8E\u4E4B\u60A0\u60A0\u6E56\u6C34"
      },
      {
        id: 13,
        name: "\u7011\u5E03\u4EBA\u6587\u610F\u8C61"
      },
      {
        id: 14,
        name: "\u96C5\u4E39\u4EBA\u6587\u6DB5\u4E7E\u5764"
      },
      {
        id: 15,
        name: "\u4F55\u4E3A3N\u65C5\u6E38\uFF1F"
      },
      {
        id: 16,
        name: "\u7011\u5E03\u7EC4\u666F\u4E0E\u89C2\u666F"
      },
      {
        id: 17,
        name: "\u60A0\u7136\u6CC9\u6C34"
      },
      {
        id: 18,
        name: "\u5730\u9707\u53CA\u706B\u5C71\u6587\u5316\u6F2B\u8C08"
      },
      {
        id: 19,
        name: "3N\u65C5\u884C\u4E4B\u957F\u767D\u5C71\u5929\u6C60"
      },
      {
        id: 20,
        name: "\u5DCD\u5DCD\u7109\u5C71\u4F55\u5904\u6765"
      },
      {
        id: 21,
        name: "\u6BC1\u706D\u8FD8\u662F\u91CD\u751F\uFF1F"
      },
      {
        id: 22,
        name: "\u795E\u79D8\u96C5\u4E39"
      },
      {
        id: 23,
        name: "\u81EA\u7136\u7F8E\u4E4B\u9B54\u5E7B\u96C5\u4E39"
      },
      {
        id: 24,
        name: "\u63ED\u79D8\u98CE\u666F\u77F3\u7684\u5F62\u6210"
      },
      {
        id: 25,
        name: "\u795E\u5947\u7011\u5E03"
      },
      {
        id: 26,
        name: "\u5730\u5B66\u666F\u89C2\u7684\u81EA\u7136\u4E0E\u4EBA\u6587\u5185\u6DB5"
      },
      {
        id: 27,
        name: "\u4E39\u971E\u4EBA\u6587\u6F2B\u8C08"
      },
      {
        id: 28,
        name: "\u4EBA\u5C71\u878D\u5408\u7684\u6587\u5316\u8F89\u714C"
      },
      {
        id: 29,
        name: "\u6DF1\u9083\u5CE1\u8C37\u4E4B\u79D8"
      },
      {
        id: 30,
        name: "\u6E56\u6CCA\u4EBA\u6587\u8DA3\u8C08"
      },
      {
        id: 31,
        name: "\u5CA9\u6EB6\u4E0E\u6D1E\u7A74\u63A2\u79D8"
      },
      {
        id: 32,
        name: "\u8D4F\u77F3\u6587\u5316\u5947\u8C08"
      },
      {
        id: 33,
        name: "\u5CE1\u8C37\u8D4F\u6790\u6587\u5316\u5947\u8C08"
      },
      {
        id: 34,
        name: "\u6CC9\u6C34\u4EBA\u6587"
      },
      {
        id: 35,
        name: "\u5730\u5B66\u666F\u89C2\u7684\u5929\u7136\u96D5\u7422"
      },
      {
        id: 36,
        name: "\u5730\u5B66\u666F\u89C2\u7684\u5929\u7136\u8BBE\u8BA1"
      },
      {
        id: 37,
        name: "\u4E39\u971E\u4E4B\u7F8E\u96BE\u5E38\u6001"
      },
      {
        id: 38,
        name: "\u6CC9\u6C34\u8DA3\u8C08"
      },
      {
        id: 39,
        name: "\u9759\u611F\u5CE1\u8C37\u4E4B\u9B45"
      },
      {
        id: 40,
        name: "\u5CA9\u6D1E\u7684\u4EBA\u6587\u6F14\u7ECE"
      },
      {
        id: 41,
        name: "\u4EC1\u8005\u4E50\u5C71"
      },
      {
        id: 42,
        name: "\u5CA9\u6D1E\u7684\u8BB0\u5FC6"
      },
      {
        id: 43,
        name: "\u5BFC\u5B66"
      },
      {
        id: 44,
        name: "\u77F3\u6587\u96C5\u97F5\u77E5\u591A\u5C11"
      },
      {
        id: 45,
        name: "\u98CE\u666F\u77F3\u4EF7\u503C\u9274\u8D4F\u56DB\u5B57\u8BC0"
      }
    ],
    contributor: "\u7696\u5C81\u7237",
    source: "\u5B66\u4E60\u901A\u81EA\u6D4B",
    license: "\u5141\u8BB8\u975E\u5546\u4E1A\u516C\u5F00\u5206\u4EAB",
    schemaVersion: 1
  },
  {
    id: "community-b34ff4c767024c56841825ef53046ac6",
    name: "\u6C49\u8BED\u7EFC\u5408\u80FD\u529B\u5B9E\u8BAD",
    shortName: "\u6C49\u8BED\u7EFC\u5408\u80FD\u529B\u5B9E\u8BAD",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 219 \u9053\u9898",
    file: "community-b34ff4c767024c56841825ef53046ac6.json",
    questionCount: 219,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "\u516D\u5341\u5143",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-98bb8896f4f400b0f2858590e97f6140",
    name: "\u5927\u5B66\u7F8E\u80B2\uFF08\u540C\u6D4E\u5927\u5B66\u7248\uFF09",
    shortName: "\u5927\u5B66\u7F8E\u80B2\uFF08\u540C\u6D4E\u5927\u5B66\u7248\uFF09",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 172 \u9053\u9898",
    file: "community-98bb8896f4f400b0f2858590e97f6140.json",
    questionCount: 172,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "leisure",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9",
    name: "\u5B8B\u5D07\u5BFC\u6F14\u6559\u4F60\u62CD\u6444\u5FAE\u7535\u5F71",
    shortName: "\u5FAE\u7535\u5F71",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u6155\u8BFE",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F3AC}",
    description: "\u5B66\u4E60\u901A \xB7 \u5B66\u751F\u81EA\u6D4B \xB7 364 \u9053\u9898\uFF0C\u5305\u542B\u4E94\u79CD\u9898\u578B",
    file: "community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json",
    questionCount: 364,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "\u6761\u5C0F\u6761",
    source: "\u5B66\u4E60\u901A\xB7\u5B66\u751F\u81EA\u6D4B",
    license: "\u516C\u5F00\u8F6C\u8F7D\u8BB8\u53EF\u672A\u72EC\u7ACB\u6838\u5B9E",
    schemaVersion: 1,
    microfilmBank: true,
    legacySubjectId: "microfilm"
  },
  {
    id: "community-8b26474390b446aaeaa89abade301fd5",
    name: "\u4E2D\u534E\u4F20\u7EDF\u6587\u5316\u4E4B\u620F\u66F2\u7470\u5B9D",
    shortName: "\u4E2D\u534E\u4F20\u7EDF\u6587\u5316\u4E4B\u620F\u66F2\u7470\u5B9D",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 249 \u9053\u9898",
    file: "community-8b26474390b446aaeaa89abade301fd5.json",
    questionCount: 249,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 2,
        name: "\u5C1A\u957F\u8363\u8BF4\u4EAC\u5267\u53D1\u5C55\uFF1A \u4F20\u627F\u4E0D\u79BB\u8C31\uFF0C\u521B\u65B0\u4E0D\u79BB\u5B97"
      },
      {
        id: 3,
        name: "\u620F\u66F2\u97F3\u4E50\u7684\u521B\u65B0\uFF1A \u5D2D\u65B0\u89C1\u89E3\u7684\u5F00\u62D3\u4E4B\u4E3E"
      },
      {
        id: 4,
        name: "\u620F\u66F2\u97F3\u4E50\u7684\u4EF7\u503C\uFF1A \u6C11\u65CF\u4F20\u627F\u7684\u7A7A\u7075\u4E4B\u7F8E"
      },
      {
        id: 5,
        name: "\u620F\u66F2\u4E4B\u4E0A\u7684\u601D\u8003\uFF1A \u7E41\u8363\u5E02\u573A\u4E0B\u5E94\u8BE5\u8FFD\u6C42\u4EC0\u4E48\u6837\u7684\u827A\u672F\uFF1F"
      },
      {
        id: 6,
        name: "\u620F\u66F2\u58F0\u8154\u7684\u56F0\u5883\uFF1A \u90FD\u5E02\u8FDB\u7A0B\u7684\u4E61\u97F3\u9690\u6CA1"
      },
      {
        id: 7,
        name: "\u674E\u6811\u5EFA\u8C08\u8C6B\u5267\u53D1\u5C55\uFF1A \u5FC3\u9178\u5B66\u827A\u59CB\uFF0C\u670D\u52A1\u767E\u59D3\u7EC8"
      },
      {
        id: 8,
        name: "\u620F\u66F2\u6D41\u6D3E\u7684\u675F\u7F1A\uFF1A \u72ED\u9698\u8BA4\u8BC6\u7684\u53D1\u5C55\u5C40\u4FC3"
      },
      {
        id: 9,
        name: "\u6C88\u94C1\u6885\u8BB2\u5DDD\u5267\u58F0\u8154\uFF1A \u7531\u6068\u8F6C\u4E3A\u7231\uFF0C\u832B\u832B\u58F0\u8154\u8DEF"
      }
    ],
    contributor: "Chordilyyy",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-22a7eb221e8f0efa341a26f7b996065e",
    name: "\u4E2D\u56FD\u540D\u753B\u4E0E\u4E2D\u534E\u6587\u5316",
    shortName: "\u4E2D\u56FD\u540D\u753B\u4E0E\u4E2D\u534E\u6587\u5316",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 161 \u9053\u9898",
    file: "community-22a7eb221e8f0efa341a26f7b996065e.json",
    questionCount: 161,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 2,
        name: "\u5F20\u62E9\u7AEF\u4E3A\u4EC0\u4E48\u753B\u4E86\u5F88\u591A\u9A74\uFF1F"
      },
      {
        id: 3,
        name: "\u300A\u6E05\u660E\u4E0A\u6CB3\u56FE\u300B\u662F\u600E\u4E48\u6D41\u4F20\u7684\u5462\uFF1F"
      },
      {
        id: 4,
        name: "\u4EC7\u82F1\u662F\u5982\u4F55\u8D70\u5411\u827A\u672F\u5DC5\u5CF0\u7684\uFF1F"
      },
      {
        id: 5,
        name: "\u201C\u8D6B\u7136\u957F\u5377\u201D\u662F\u5982\u4F55\u4F5C\u6210\u7684\uFF1F"
      },
      {
        id: 6,
        name: "\u4E7E\u9686\u7687\u5E1D\u662F\u600E\u4E48\u793C\u9047\u90CE\u4E16\u5B81\u7684\uFF1F"
      },
      {
        id: 7,
        name: "\u9EC4\u516C\u671B\u662F\u600E\u4E48\u88AB\u7275\u8FDE\u4E0B\u72F1\u7684\uFF1F"
      },
      {
        id: 8,
        name: "\u300A\u6E05\u660E\u4E0A\u6CB3\u56FE\u300B\u6709\u54EA\u4E9B\u7591\u70B9\u5462\uFF1F"
      },
      {
        id: 9,
        name: "\u90CE\u4E16\u5B81\u662F\u600E\u4E48\u63CF\u7ED8\u5EB7\u4E7E\u76DB\u4E16\u7684\uFF1F"
      },
      {
        id: 10,
        name: "\u5B8B\u5FBD\u5B97\u6709\u600E\u6837\u7684\u56FD\u571F\u60C5\u6000\uFF1F"
      },
      {
        id: 11,
        name: "\u201C\u660E\u56DB\u5BB6\u201D\u6709\u7740\u600E\u6837\u7684\u7CBE\u5F69\u4EBA\u751F\uFF1F"
      },
      {
        id: 12,
        name: "\u9EC4\u516C\u671B\u4E3A\u4EC0\u4E48\u4F1A\u9009\u62E9\u201C\u5165\u9053\u201D\uFF1F"
      },
      {
        id: 13,
        name: "\u300A\u6C49\u5BAB\u6625\u6653\u56FE\u300B\u63CF\u7ED8\u7684\u4EC5\u4EC5\u662F\u6C49\u4EE3\u5BAB\u5EF7\u5417\uFF1F"
      },
      {
        id: 14,
        name: "\u5F20\u62E9\u7AEF\u4E3A\u4EC0\u4E48\u4F1A\u753B\u300A\u6E05\u660E\u4E0A\u6CB3\u56FE\u300B\u5462\uFF1F"
      },
      {
        id: 15,
        name: "\u6C74\u6881\u7684\u5E02\u4E95\u751F\u6D3B\u662F\u600E\u6837\u7684\uFF1F"
      },
      {
        id: 16,
        name: "\u5B8B\u5FBD\u5B97\u662F\u600E\u6837\u4E00\u4E2A\u7687\u5E1D\uFF1F"
      },
      {
        id: 17,
        name: "\u4E2D\u56FD\u4EBA\u5BF9\u9A6C\u6709\u7740\u600E\u6837\u7684\u611F\u60C5\uFF1F"
      },
      {
        id: 18,
        name: "\u4EC7\u82F1\u5728\u300A\u6C49\u5BAB\u6625\u6653\u56FE\u300B\u91CC\u753B\u4E86\u4E9B\u4EC0\u4E48\uFF1F"
      },
      {
        id: 19,
        name: "\u300A\u6C49\u5BAB\u6625\u6653\u56FE\u300B\u7684\u80CC\u540E\u6709\u54EA\u4E9B\u6545\u4E8B\u5462\uFF1F"
      },
      {
        id: 20,
        name: "\u90CE\u4E16\u5B81\u662F\u600E\u4E48\u8FDB\u5165\u6E05\u5EF7\u7684\uFF1F"
      },
      {
        id: 21,
        name: "\u300A\u5BCC\u6625\u5C71\u5C45\u56FE\u300B\u80FD\u5426\u5408\u800C\u4E3A\u4E00\uFF1F"
      },
      {
        id: 22,
        name: "\u738B\u5E0C\u5B5F\u7A76\u7ADF\u600E\u6837\u4E00\u4E2A\u4EBA\uFF1F"
      },
      {
        id: 23,
        name: "\u6E05\u4EBA\u4E3A\u4F55\u8BEF\u5224\u4E86\u300A\u5BCC\u6625\u5C71\u5C45\u56FE\u300B\u771F\u8FF9\uFF1F"
      },
      {
        id: 24,
        name: "\u300A\u5343\u91CC\u6C5F\u5C71\u56FE\u300B\u4E3A\u4EC0\u4E48\u80FD\u540D\u5782\u5343\u53E4\uFF1F"
      },
      {
        id: 25,
        name: "\u300A\u5343\u91CC\u6C5F\u5C71\u56FE\u300B\u662F\u600E\u4E48\u6D41\u4F20\u7684\uFF1F"
      },
      {
        id: 26,
        name: "\u4EC7\u82F1\u548C\u9F50\u767D\u77F3\u6709\u7740\u600E\u6837\u7684\u5F02\u540C\uFF1F"
      }
    ],
    contributor: "Chordilyyy",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-fe2099edcb0e7fe97b9b60070e4c5c9a",
    name: "\u7ED8\u753B\u91CC\u7684\u4E2D\u56FD\uFF1A\u8D70\u8FDB\u5927\u5E08\u4E0E\u7ECF\u5178",
    shortName: "\u7ED8\u753B\u91CC\u7684\u4E2D\u56FD\uFF1A\u8D70\u8FDB\u5927\u5E08\u4E0E\u7ECF\u5178",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 206 \u9053\u9898",
    file: "community-fe2099edcb0e7fe97b9b60070e4c5c9a.json",
    questionCount: 206,
    lectures: [
      {
        id: 1,
        name: "\u878D\u4E60\u897F\u753B"
      },
      {
        id: 2,
        name: "\u6728\u523B\u793E\u56E2"
      },
      {
        id: 3,
        name: "\u793E\u56E2"
      },
      {
        id: 4,
        name: "\u9F50\u767D\u77F3"
      },
      {
        id: 5,
        name: "\u989C\u6587\u6A11\u3001\u6F58\u7389\u826F\u53CA\u7559\u65E5\u753B\u5BB6"
      },
      {
        id: 6,
        name: "\u73B0\u4EE3\u4E3B\u4E49\u7684\u8870\u5FAE"
      },
      {
        id: 7,
        name: "\u6D77\u6D3E\u5F62\u6210"
      },
      {
        id: 8,
        name: "\u9EC4\u5BBE\u8679"
      },
      {
        id: 9,
        name: "\u4F20\u7EDF\u4E3B\u4E49\u8005"
      },
      {
        id: 10,
        name: "\u5DE6\u7FFC\u7F8E\u672F\u5BB6\u8054\u76DF"
      },
      {
        id: 11,
        name: "\u79D1\u5B66\u4E0E\u6C11\u4E3B"
      },
      {
        id: 12,
        name: "\u80CC\u666F"
      },
      {
        id: 13,
        name: "\u5728\u6C11\u65CF\u5316\u5B9E\u8DF5\u4E2D\u7684\u753B\u5BB6\uFF08\u4E0B\uFF09"
      },
      {
        id: 14,
        name: "\u4E2D\u56FD\u827A\u672F\u5BB6\u7684\u5199\u5B9E\u4E3B\u4E49"
      },
      {
        id: 15,
        name: "\u4E2D\u534E\u72EC\u7ACB\u7F8E\u672F\u534F\u4F1A\u3001\u6797\u98CE\u7720"
      },
      {
        id: 16,
        name: "\u5B66\u6821\u53CA\u80CC\u666F"
      },
      {
        id: 17,
        name: "\u6F2B\u753B\u4E0E\u6F2B\u753B\u5BB6"
      },
      {
        id: 18,
        name: "\u4E89\u8BBA"
      },
      {
        id: 19,
        name: "\u7248\u753B\u7684\u53D8\u5316"
      },
      {
        id: 20,
        name: "\u300A\u5728\u5EF6\u5B89\u6587\u827A\u5EA7\u8C08\u4F1A\u4E0A\u7684\u8BB2\u8BDD\u300B"
      },
      {
        id: 21,
        name: "\u5B66\u6821\u53CA\u8FC1\u5F99"
      },
      {
        id: 22,
        name: "\u9C81\u8FC5\u827A\u672F\u5B66\u9662"
      },
      {
        id: 23,
        name: "\u65B0\u56FD\u753B\uFF1A\u9AD8\u5251\u7236"
      },
      {
        id: 24,
        name: "\u5168\u56FD\u7F8E\u5C55\u53CA\u5F90\u60B2\u9E3F"
      },
      {
        id: 25,
        name: "\u201C\u4E2D\u56FD\u753B\u201D\u4E00\u8BCD\u7684\u4EA7\u751F"
      },
      {
        id: 26,
        name: "\u7F8E\u672F\u601D\u60F3\u7684\u5C55\u5F00"
      },
      {
        id: 27,
        name: "\u4F20\u7EDF\u4E3B\u4E49\u601D\u60F3\u4E0E\u610F\u8BC6\u5F62\u6001"
      },
      {
        id: 28,
        name: "\u9648\u5E08\u66FE"
      },
      {
        id: 29,
        name: "\u8521\u5143\u57F9\u7684\u7F8E\u672F\u601D\u60F3"
      },
      {
        id: 30,
        name: "\u6D77\u6D3E\u753B\u5BB6"
      },
      {
        id: 31,
        name: "\u5E9E\u85B0\u7439\u4E0E\u51B3\u6F9C\u793E"
      },
      {
        id: 32,
        name: "\u9C81\u8FC5\u7684\u5DE5\u4F5C"
      },
      {
        id: 33,
        name: "\u5218\u6D77\u7C9F"
      },
      {
        id: 34,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 35,
        name: "\u56FD\u5B66\u7814\u7A76"
      },
      {
        id: 36,
        name: "\u5728\u6C11\u65CF\u5316\u5B9E\u8DF5\u4E2D\u7684\u753B\u5BB6\uFF08\u4E0A\uFF09"
      },
      {
        id: 37,
        name: "\u5F20\u5927\u5343\u53CA\u5176\u4ED6\u4F20\u7EDF\u4E3B\u4E49\u753B\u5BB6"
      },
      {
        id: 38,
        name: "\u7B2C\u4E09\u5385\u548C\u65B0\u7684\u6728\u523B\u7EC4\u7EC7"
      },
      {
        id: 39,
        name: "\u897F\u65B9\u6587\u660E\u7684\u5F71\u54CD\u4E0E\u4F20\u7EDF\u601D\u60F3\u7684\u8C03\u9002 \u56FD\u7EDF\u533A\u7684\u827A\u672F"
      }
    ],
    contributor: "\u6765\u8D22",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-8b2e132409d98872a5680b9104e7d99d",
    name: "\u5927\u56FD\u5175\u5668",
    shortName: "\u5927\u56FD\u5175\u5668",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 200 \u9053\u9898",
    file: "community-8b2e132409d98872a5680b9104e7d99d.json",
    questionCount: 200,
    lectures: [
      {
        id: 1,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u9AD8\u5C04\u70AE\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 2,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u674E\u9B41\u6B66\u9662\u58EB\u8C08\u69B4\u5F39\u70AE\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 3,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u6731\u5FB7\u5143\u5E05\u4E0E\u201C\u4E2D\u56FD\u9769\u547D\u7B2C\u4E00\u67AA\u201D"
      },
      {
        id: 4,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u5218\u5C1A\u5408\u9662\u58EB\u8C08\u5E38\u89C4\u5F39\u836F\u9632\u9759\u7535\u5B89\u5168"
      },
      {
        id: 5,
        name: "\u4E2D\u56FD\u6545\u4E8B\uFF1A\u4EAB\u8A89\u4E16\u754C\u7684\u56FD\u4EA763\u5F0F\u706B\u7BAD\u70AE"
      },
      {
        id: 6,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u6218\u7565\u5BFC\u5F39\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 7,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u674E\u9B41\u6B66\u9662\u58EB\u8C08\u9AD8\u5C04\u70AE\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 8,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA754\u5F0F\u624B\u67AA\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 9,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA7125\u6BEB\u7C73\u7834\u7532\u5F39\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 10,
        name: "\u4E2D\u56FD\u6545\u4E8B\uFF1A\u8BA9\u4E2D\u534E\u6C11\u65CF\u4E3A\u4E4B\u9A84\u50B2\u7684\u201C\u4E24\u5F39\u4E00\u661F\u201D"
      },
      {
        id: 11,
        name: "\u519B\u5DE5\u6545\u4E8B\uFF1A\u6A2A\u7A7A\u51FA\u4E16\u7684\u4E2D\u56FD\u201C\u672B\u654F\u5F39\u201D"
      },
      {
        id: 12,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6735\u82F1\u8D24\u9662\u58EB\u8C08\u51B2\u950B\u67AA\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 13,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u738B\u54F2\u8363\u9662\u58EB\u8C08\u88C5\u7532\u9632\u62A4\u4E0E\u53CD\u88C5\u7532\u5F39\u836F\u7684\u53D1\u5C55"
      },
      {
        id: 14,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u5B64\u80C6\u82F1\u96C4\u5218\u5149\u5B50\u4E0E50\u5F0F\u51B2\u950B\u67AA"
      },
      {
        id: 15,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u82F1\u96C4\u673A\u67AA\u624B\u5F90\u6CFD\u8D35\u4E0E56\u5F0F\u8F7B\u673A\u67AA"
      },
      {
        id: 16,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6735\u82F1\u8D24\u9662\u58EB\u8C08\u6B65\u67AA\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 17,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u672B\u654F\u5F39\u7684\u4F5C\u7528\u539F\u7406\u548C\u7ED3\u6784"
      },
      {
        id: 18,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u6218\u7565\u5BFC\u5F39\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 19,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u53CD\u8230\u5BFC\u5F39\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 20,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u7834\u7532\u5F39\u7684\u6982\u5FF5\u548C\u7279\u70B9"
      },
      {
        id: 21,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u8FEB\u51FB\u70AE\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 22,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA756\u5F0F\u8F7B\u673A\u67AA\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 23,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u9632\u7A7A\u5BFC\u5F39\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 24,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u5218\u6C38\u624D\u9662\u58EB\u8C08\u5BFC\u5F39\u6B66\u5668\u7684\u4F5C\u6218\u539F\u7406"
      },
      {
        id: 25,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6735\u82F1\u8D24\u9662\u58EB\u8C08\u624B\u67AA\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 26,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u8FEB\u51FB\u70AE\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 27,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u6B65\u67AA\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 28,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u7A7F\u7532\u5F39\u7684\u4F5C\u7528\u539F\u7406\u548C\u7ED3\u6784"
      },
      {
        id: 29,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u624B\u67AA\u7684\u6982\u5FF5\u548C\u7279\u70B9"
      },
      {
        id: 30,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u6211\u519B\u7528\u5BFC\u5F39\u6E38\u51FB\u6218\u51FB\u843D\u7F8E\u5236U-2\u9AD8\u7A7A\u4FA6\u5BDF\u673A"
      },
      {
        id: 31,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u673A\u67AA\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 32,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA771\u5F0F100\u6BEB\u7C73\u8131\u58F3\u7A7F\u7532\u5F39\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 33,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u51B2\u950B\u67AA\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 34,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u6B65\u67AA\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 35,
        name: "\u519B\u5DE5\u6545\u4E8B\uFF1A\u519B\u5DE5\u6CF0\u6597\u5218\u9F0E\u7684\u8FEB\u51FB\u70AE\u60C5\u7F18"
      },
      {
        id: 36,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u9632\u7A7A\u5BFC\u5F39\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 37,
        name: "\u4E2D\u56FD\u6545\u4E8B\uFF1A\u611F\u52A8\u4E2D\u56FD\u7684\u6392\u96F7\u82F1\u96C4\u675C\u5BCC\u56FD"
      },
      {
        id: 38,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u9AD8\u5C04\u70AE\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 39,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA7\u7EA2\u7BAD73\u53CD\u5766\u514B\u5BFC\u5F39\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 40,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u7A7F\u7532\u5F39\u7684\u6982\u5FF5\u548C\u53D1\u5C55\u53F2"
      },
      {
        id: 41,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u69B4\u5F39\u70AE\u7684\u6982\u5FF5\u548C\u7ED3\u6784"
      },
      {
        id: 42,
        name: "\u4E2D\u56FD\u6545\u4E8B\uFF1A\u9886\u5148\u4E16\u754C\u7684\u56FD\u4EA7\u7EA2\u7BAD\u7CFB\u5217\u53CD\u5766\u514B\u5BFC\u5F39"
      },
      {
        id: 43,
        name: "\u4E2D\u56FD\u6545\u4E8B\uFF1A\u6D77\u4E0A\u60CA\u96F7\u56FD\u4EA7\u201C\u9E70\u51FB\u201D\u7CFB\u5217\u53CD\u8230\u5BFC\u5F39"
      },
      {
        id: 44,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u89E3\u653E\u519B\u70AE\u51FB\u82F1\u56FD\u201C\u7D2B\u77F3\u82F1\u201D\u53F7\u519B\u8230"
      },
      {
        id: 45,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A1974\u5E74\u897F\u6C99\u6D77\u6218\u4E2D\u201C\u5C0F\u8247\u6253\u5927\u8230\u201D"
      },
      {
        id: 46,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u5218\u6C38\u624D\u9662\u58EB\u8C08\u5BFC\u5F39\u6B66\u5668\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 47,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u53CD\u5766\u514B\u5BFC\u5F39\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 48,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA756\u5F0F\u81EA\u52A8\u6B65\u67AA\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 49,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u706B\u7BAD\u70AE\u7684\u7ED3\u6784\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 50,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u5730\u96F7\u7684\u6982\u5FF5\u548C\u7ED3\u6784"
      },
      {
        id: 51,
        name: "\u519B\u5DE5\u6545\u4E8B\uFF1A\u9C9C\u4E3A\u4EBA\u77E5\u7684\u4E2D\u56FD\u667A\u9020\u201C\u516B\u4E00\u5F0F\u201D\u9A6C\u6B65\u67AA"
      },
      {
        id: 52,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u706B\u7BAD\u70AE\u7684\u6982\u5FF5\u548C\u7279\u70B9"
      },
      {
        id: 53,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u7834\u7532\u5F39\u7684\u7ED3\u6784\u7C7B\u578B\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 54,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u674E\u9B41\u6B66\u9662\u58EB\u8C08\u8FEB\u51FB\u70AE\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 55,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6735\u82F1\u8D24\u9662\u58EB\u8C08\u673A\u67AA\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 56,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u738B\u6CFD\u5C71\u9662\u58EB\u8C08\u706B\u70B8\u836F\u5728\u73B0\u4EE3\u6218\u4E89\u4E2D\u7684\u4F5C\u7528"
      },
      {
        id: 57,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u624B\u67AA\u7684\u5206\u7C7B\u3001\u7ED3\u6784\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 58,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u5F20\u9521\u7965\u9662\u58EB\u8C08\u7535\u5B50\u5BF9\u6297\u6280\u672F\u7684\u8FD0\u7528\u4E0E\u53D1\u5C55"
      },
      {
        id: 59,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u82CF\u54F2\u5B50\u9662\u58EB\u8C08\u69B4\u5F39\u70AE\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 60,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u673A\u67AA\u7684\u7ED3\u6784\u7EC4\u6210\u53CA\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 61,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u706B\u70AE\u6B66\u5668\u7684\u5206\u7C7B\u548C\u7279\u70B9"
      },
      {
        id: 62,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA765\u5F0F\u53CC37\u6BEB\u7C73\u9AD8\u5C04\u70AE\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 63,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u51B2\u950B\u67AA\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 64,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u53CD\u8230\u5BFC\u5F39\u7684\u6982\u5FF5\u3001\u7279\u70B9\u548C\u5206\u7C7B"
      },
      {
        id: 65,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6768\u6811\u5174\u9662\u58EB\u8C08\u706B\u7BAD\u5F39\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 66,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA783\u5F0F122\u6BEB\u7C73\u69B4\u5F39\u70AE\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 67,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u6768\u7ECD\u537F\u9662\u58EB\u8C08\u672B\u654F\u5F39\u7684\u53D1\u5C55\u8D8B\u52BF"
      },
      {
        id: 68,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u5730\u96F7\u7684\u5206\u7C7B\u548C\u5E03\u96F7\u626B\u96F7\u6280\u672F"
      },
      {
        id: 69,
        name: "\u519B\u5DE5\u6545\u4E8B\uFF1A\u674E\u9B41\u6B66\u9662\u58EB\u4E0E\u56FD\u4EA74-25\u81EA\u884C\u9AD8\u70AE"
      },
      {
        id: 70,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 71,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA785\u5F0F\u51B2\u950B\u67AA\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 72,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA772\u5F0F\u53CD\u5766\u514B\u5730\u96F7\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 73,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u672B\u654F\u5F39\u7684\u6982\u5FF5\u548C\u7279\u70B9"
      },
      {
        id: 74,
        name: "\u7406\u8BBA\u6559\u5B66\uFF1A\u53CD\u5766\u514B\u5BFC\u5F39\u7684\u7ED3\u6784\u7EC4\u6210\u548C\u4F5C\u7528\u539F\u7406"
      },
      {
        id: 75,
        name: "\u7EA2\u8272\u6545\u4E8B\uFF1A\u5BF9\u5370\u81EA\u536B\u53CD\u51FB\u6218\u4E2D\u7684\u56FD\u4EA756\u5F0F\u706B\u7BAD\u7B52"
      },
      {
        id: 76,
        name: "\u9662\u58EB\u8BBF\u8C08\uFF1A\u5F20\u9521\u7965\u9662\u58EB\u8C08\u5BF9...\u9632\u7A7A\u5BFC\u5F39\u6B66\u5668\u7CFB\u7EDF\u4E2D\u7684\u5E94\u7528"
      },
      {
        id: 77,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA782\u5F0F130\u6BEB\u7C73\u706B\u7BAD\u70AE\u62C6\u88C5\u5B9E\u9A8C"
      },
      {
        id: 78,
        name: "\u5B9E\u8DF5\u6559\u5B66\uFF1A\u56FD\u4EA782\u6BEB\u7C73\u8FEB\u51FB\u70AE\u62C6\u88C5\u5B9E\u9A8C"
      }
    ],
    contributor: "\u8D77\u7ACB",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-907b817b0d9e9aa903ed79d8006624b0",
    name: "\u4E66\u6CD5\u9274\u8D4F",
    shortName: "\u4E66\u6CD5\u9274\u8D4F",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 305 \u9053\u9898",
    file: "community-907b817b0d9e9aa903ed79d8006624b0.json",
    questionCount: 305,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "\u52A0\u52D2\u6BD4\u6C34\u7A3B",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-538f00090bbd1b1402e034d8f5ed0121",
    name: "\u820C\u5C16\u4E0A\u7684\u690D\u7269\u5B66",
    shortName: "\u820C\u5C16\u4E0A\u7684\u690D\u7269\u5B66",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 429 \u9053\u9898",
    file: "community-538f00090bbd1b1402e034d8f5ed0121.json",
    questionCount: 429,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "SaltGardenia",
    source: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 \u820C\u5C16\u4E0A\u7684\u690D\u7269\u5B66",
    license: "\u7528\u6237\u6295\u7A3F\u5E76\u540C\u610F\u516C\u5F00\u5171\u4EAB\uFF08\u9898\u5E93\u6765\u6E90\u672A\u58F0\u660E\u5F00\u653E\u8BB8\u53EF\uFF09",
    schemaVersion: 1
  },
  {
    id: "community-716b885920a24ff7bbb9957255ab83fb",
    name: "\u65B0\u4E2D\u56FD\u53F2",
    shortName: "\u65B0\u4E2D\u56FD\u53F2",
    category: "\u4E13\u4E1A\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 689 \u9053\u9898",
    file: "community-716b885920a24ff7bbb9957255ab83fb.json",
    questionCount: 689,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 2,
        name: "\u534F\u5546\u6C11\u4E3B"
      },
      {
        id: 3,
        name: "\u6C11\u65CF\u81EA\u8C6A\u611F\u548C\u7231\u56FD\u4E3B\u4E49\u60C5\u6000\u6210\u4E3A\u65B0\u793E\u4F1A\u6F6E\u6D41"
      },
      {
        id: 4,
        name: "\u5B8F\u89C2\u8C03\u63A7\u7B49\u6539\u9769\u4E3E\u63AA\u4E0E\u5B9E\u884C\u5206\u7A0E\u5236"
      },
      {
        id: 5,
        name: "\u793E\u4F1A\u4E3B\u4E49\u521D\u7EA7\u9636\u6BB5\u7406\u8BBA\u548C\u515A\u7684\u57FA\u672C\u8DEF\u7EBF\u7684\u5236\u5B9A"
      },
      {
        id: 6,
        name: "\u9093\u5C0F\u5E73\u5357\u65B9\u8C08\u8BDD\u7684\u65F6\u4EE3\u80CC\u666F"
      },
      {
        id: 7,
        name: "\u56FD\u6C11\u7ECF\u6D4E\u548C\u653F\u6CBB\u5173\u7CFB\u7684\u8C03\u6574"
      },
      {
        id: 8,
        name: "\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u5B9E\u73B0\u91CD\u5927\u8FDB\u5C55 \u6269\u5927\u4E2D\u7B49\u6536\u5165\u7FA4\u4F53"
      },
      {
        id: 9,
        name: "\u5728\u4E25\u5CFB\u8003\u9A8C\u4E2D\u6DF1\u5316\u6539\u9769\u5F00\u653E \u4E2D\u5171\u5341\u4E09\u5C4A\u56DB\u4E2D\u5168\u4F1A"
      },
      {
        id: 10,
        name: "\u5168\u9762\u603B\u7ED3\u515A\u7684\u767E\u5E74\u594B\u6597\u91CD\u5927\u6210\u5C31\u548C\u5386\u53F2\u7ECF\u9A8C"
      },
      {
        id: 11,
        name: "\u540C\u5468\u8FB9\u56FD\u5BB6\u53CB\u597D\u5173\u7CFB\u4E0D\u65AD\u6DF1\u5316"
      },
      {
        id: 12,
        name: "\u8FC7\u6E21\u65F6\u671F\u603B\u8DEF\u7EBF\u7684\u63D0\u51FA"
      },
      {
        id: 13,
        name: "\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u5B9E\u73B0\u91CD\u5927\u8FDB\u5C55"
      },
      {
        id: 14,
        name: "\u7F14\u7ED3\u300A\u4E2D\u82CF\u53CB\u597D\u540C\u76DF\u4E92\u52A9\u6761\u7EA6\u300B"
      },
      {
        id: 15,
        name: "\u6210\u529F\u4E3E\u529E\u5317\u4EAC\u5965\u8FD0\u4F1A\u3001\u6B8B\u5965\u4F1A\u548C\u4E0A\u6D77\u4E16\u535A\u4F1A"
      },
      {
        id: 16,
        name: "\u897F\u90E8\u5927\u5F00\u53D1\u6218\u7565"
      },
      {
        id: 17,
        name: "\u300A\u8BBA\u5341\u5927\u5173\u7CFB\u300B\u7684\u53D1\u8868"
      },
      {
        id: 18,
        name: "\u6539\u9769\u5F00\u653E\u7684\u521D\u6B65\u5C55\u5F00"
      },
      {
        id: 19,
        name: "\u521D\u6B65\u5EFA\u7ACB\u793E\u4F1A\u4E3B\u4E49\u5E02\u573A\u7ECF\u6D4E\u4F53\u5236"
      },
      {
        id: 20,
        name: "\u201C\u5927\u8DC3\u8FDB\u201D\u4E0E\u56FD\u6C11\u7ECF\u6D4E\u7684\u8C03\u6574"
      },
      {
        id: 21,
        name: "\u62E8\u4E71\u53CD\u6B63\u4EFB\u52A1\u7684\u80DC\u5229\u5B8C\u6210"
      },
      {
        id: 22,
        name: "\u4E2D\u56FD\u7279\u8272\u54F2\u5B66\u793E\u4F1A\u79D1\u5B66"
      },
      {
        id: 23,
        name: "\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u53D6\u5F97\u4F1F\u5927\u5386\u53F2\u6027\u6210\u5C31"
      },
      {
        id: 24,
        name: "\u4E2D\u56FD\u68A6"
      },
      {
        id: 25,
        name: "\u5F00\u5C55\u7766\u90BB\u5916\u4EA4"
      },
      {
        id: 26,
        name: "\u4E2D\u5171\u5341\u4E5D\u5927"
      },
      {
        id: 27,
        name: "\u8131\u8D2B\u653B\u575A\u6218"
      },
      {
        id: 28,
        name: "\u79EF\u6781\u5F00\u5C55\u591A\u8FB9\u5916\u4EA4\u6D3B\u52A8"
      },
      {
        id: 29,
        name: "\u8D2F\u5F7B\u65B0\u53D1\u5C55\u7406\u5FF5\u4E0E\u63A8\u52A8\u9AD8\u8D28\u91CF\u53D1\u5C55 \u65B0\u53D1\u5C55\u7406\u5FF5"
      },
      {
        id: 30,
        name: "\u9093\u5C0F\u5E73\u5357\u65B9\u8C08\u8BDD\u7684\u91CD\u5927\u610F\u4E49"
      },
      {
        id: 31,
        name: "\u6C11\u65CF\u533A\u57DF\u81EA\u6CBB\u5236\u5EA6\u7684\u63A8\u884C"
      },
      {
        id: 32,
        name: "\u593A\u53D6\u65B0\u65F6\u4EE3\u4E2D\u56FD\u7279\u8272\u793E\u4F1A\u4E3B\u4E49\u4F1F\u5927\u80DC\u5229 \u4E2D\u5171\u5341\u4E5D\u5927"
      },
      {
        id: 33,
        name: "\u73B0\u4EE3\u5316\u7ECF\u6D4E\u4F53\u7CFB"
      },
      {
        id: 34,
        name: "\u300A\u5173\u4E8E\u7ECF\u6D4E\u4F53\u5236\u6539\u9769\u7684\u51B3\u5B9A\u300B"
      },
      {
        id: 35,
        name: "\u5168\u65B9\u4F4D\u5916\u4EA4\u683C\u5C40\u7684\u5F62\u6210"
      },
      {
        id: 36,
        name: "\u6B63\u786E\u5904\u7406\u4EBA\u6C11\u5185\u90E8\u77DB\u76FE\u7406\u8BBA\u7684\u63D0\u51FA"
      },
      {
        id: 37,
        name: "\u793E\u4F1A\u4E3B\u4E49\u6838\u5FC3\u4EF7\u503C\u89C2"
      },
      {
        id: 38,
        name: "\u65B0\u4E2D\u56FD70\u591A\u5E74\u7684\u8F89\u714C\u6210\u5C31\u4E0E\u5B9D\u8D35\u7ECF\u9A8C"
      },
      {
        id: 39,
        name: "\u793E\u4F1A\u4E3B\u4E49\u653F\u6CBB\u5236\u5EA6\u7684\u786E\u7ACB"
      },
      {
        id: 40,
        name: "\u65B0\u65F6\u4EE3\u7684\u594B\u6597\u76EE\u6807\u4E0E\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u7684\u6218\u7565\u90E8\u7F72"
      },
      {
        id: 41,
        name: "\u6CBB\u7406\u6574\u987F"
      },
      {
        id: 42,
        name: "\u79D1\u6559\u5174\u56FD\u6218\u7565"
      },
      {
        id: 43,
        name: "\u73AF\u4FDD\u7763\u5BDF"
      },
      {
        id: 44,
        name: "\u7956\u56FD\u7EDF\u4E00\u5927\u4E1A\u7684\u65B0\u8FDB\u5C55"
      },
      {
        id: 45,
        name: "\u52A0\u5927\u73AF\u5883\u4FDD\u62A4\u529B\u5EA6"
      },
      {
        id: 46,
        name: "\u53EF\u6301\u7EED\u53D1\u5C55\u6218\u7565"
      },
      {
        id: 47,
        name: "\u6CA1\u6536\u5B98\u50DA\u8D44\u672C\uFF0C\u5EFA\u7ACB\u56FD\u8425\u7ECF\u6D4E"
      },
      {
        id: 48,
        name: "\u4E2D\u56FD\u7279\u8272\u793E\u4F1A\u4E3B\u4E49\u5236\u5EA6\u4F18\u52BF"
      },
      {
        id: 49,
        name: "\u793E\u4F1A\u4E3B\u4E49\u6539\u9020\u7684\u80DC\u5229\uFF08\u4E0A\uFF09"
      },
      {
        id: 50,
        name: "\u5168\u9762\u4ECE\u4E25\u6CBB\u515A\u6210\u6548\u5353\u8457 \u4E2D\u5171\u5341\u516B\u5C4A\u516D\u4E2D\u5168\u4F1A"
      },
      {
        id: 51,
        name: "\u515A\u7684\u4E8C\u5341\u5927\u7684\u53EC\u5F00\u548C\u4EE5\u4E2D\u56FD\u5F0F\u73B0\u4EE3\u5316\u5168\u9762\u63A8\u8FDB\u4E2D\u534E\u6C11\u65CF\u4F1F\u5927\u590D\u5174 \u4EE5\u4E2D\u56FD\u5F0F\u73B0\u4EE3\u5316\u5168\u9762\u63A8\u8FDB\u4E2D\u534E\u6C11\u65CF\u4F1F\u5927\u590D\u5174"
      },
      {
        id: 52,
        name: "\u7EDF\u4E00\u5927\u9646\u4E0E\u5EFA\u7ACB\u5404\u7EA7\u4EBA\u6C11\u653F\u6743"
      },
      {
        id: 53,
        name: "\u6297\u7F8E\u63F4\u671D\uFF0C\u4FDD\u5BB6\u536B\u56FD"
      },
      {
        id: 54,
        name: "\u63D0\u51FA\u6784\u5EFA\u793E\u4F1A\u4E3B\u4E49\u548C\u8C10\u793E\u4F1A\u6218\u7565\u76EE\u6807"
      },
      {
        id: 55,
        name: "\u53CD\u53F3\u6597\u4E89\u53CA\u5176\u6269\u5927\u5316"
      },
      {
        id: 56,
        name: "\u7EFF\u6C34\u9752\u5C71\u5C31\u662F\u91D1\u5C71\u94F6\u5C71"
      },
      {
        id: 57,
        name: "\u5F62\u6210\u4E86\u5168\u65B9\u4F4D\u3001\u591A\u5C42\u4F19\u3001\u89C1\u9886\u57DF\u7684\u5BF9\u5916\u5F00\u653E\u683C\u5C40"
      },
      {
        id: 58,
        name: "\u81EA\u4E3B\u521B\u65B0\u80FD\u529B\u5F97\u5230\u52A0\u5F3A"
      },
      {
        id: 59,
        name: "\u593A\u53D6\u5168\u9762\u5EFA\u6210\u793E\u4F1A\u4E3B\u4E49\u73B0\u4EE3\u5316\u5F3A\u56FD\u65B0\u80DC\u5229"
      },
      {
        id: 60,
        name: "1982\u5E74\u5BAA\u6CD5"
      },
      {
        id: 61,
        name: "\u5168\u9762\u6DF1\u5316\u6539\u9769\u53D6\u5F97\u91CD\u5927\u7A81\u7834 \u4E2D\u5171\u5341\u516B\u5C4A\u4E09\u4E2D\u5168\u4F1A"
      },
      {
        id: 62,
        name: "\u63A8\u52A8\u793E\u4F1A\u4E3B\u4E49\u6587\u5316\u5927\u53D1\u5C55\u5927\u7E41\u8363"
      },
      {
        id: 63,
        name: "\u5168\u9762\u5EFA\u8BBE\u5C0F\u5EB7\u793E\u4F1A\u7684\u5B8F\u4F1F\u76EE\u6807\u548C\u65B0\u8981\u6C42"
      },
      {
        id: 64,
        name: "\u79EF\u6781\u5F00\u5C55\u591A\u8FB9\u5916\u4EA4"
      },
      {
        id: 65,
        name: "\u8131\u8D2B\u653B\u575A\u53D6\u5F97\u5168\u9762\u80DC\u5229"
      },
      {
        id: 66,
        name: "\u52A0\u5FEB\u8F6C\u53D8\u7ECF\u6D4E\u53D1\u5C55\u65B9\u5F0F"
      },
      {
        id: 67,
        name: "\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u76EE\u6807\u5982\u671F\u5B9E\u73B0"
      },
      {
        id: 68,
        name: "\u65B0\u4E2D\u56FD70\u591A\u5E74\u7684\u594B\u6597\u5386\u7A0B\u53CA\u5176\u91CD\u5927\u610F\u4E49"
      },
      {
        id: 69,
        name: "\u4E2D\u5171\u516B\u5927\u8DEF\u7EBF\u7684\u5236\u5B9A"
      },
      {
        id: 70,
        name: "\u901A\u8FC7\u300A\u5173\u4E8E\u515A\u7684\u767E\u5E74\u594B\u6597\u91CD\u5927\u6210\u5C31\u548C\u5386\u53F2\u7ECF\u9A8C\u7684\u51B3\u8BAE\u300B"
      },
      {
        id: 71,
        name: "\u793E\u4F1A\u4E3B\u4E49\u57FA\u672C\u7ECF\u6D4E\u5236\u5EA6\u7684\u5EFA\u7ACB"
      },
      {
        id: 72,
        name: "\u8131\u79BB\u5B9E\u9645\u7684\u201C\u5927\u8DC3\u8FDB\u201D"
      },
      {
        id: 73,
        name: "\u793E\u4F1A\u4E3B\u4E49\u5EFA\u8BBE\u9053\u8DEF\u63A2\u7D22\u7684\u826F\u597D\u5F00\u7AEF"
      },
      {
        id: 74,
        name: "\u5168\u9762\u4F9D\u6CD5\u6CBB\u56FD\u8FC8\u51FA\u91CD\u5927\u6B65\u4F10 \u4E2D\u5171\u5341\u516B\u5C4A\u56DB\u4E2D\u5168\u4F1A"
      },
      {
        id: 75,
        name: "\u6E2F\u73E0\u6FB3\u5927\u6865"
      },
      {
        id: 76,
        name: "\u5B9E\u884C\u4EBA\u6C11\u4EE3\u8868\u5927\u4F1A\u5236\u5EA6"
      },
      {
        id: 77,
        name: "\u5168\u9762\u6DF1\u5316\u6539\u9769\u53D6\u5F97\u91CD\u5927\u7A81\u7834"
      },
      {
        id: 78,
        name: "\u51FA\u5E2D\u65E5\u5185\u74E6\u4F1A\u8BAE\u548C\u4E07\u9686\u4F1A\u8BAE"
      },
      {
        id: 79,
        name: "\u7ECF\u6D4E\u53D1\u5C55\u5B9E\u73B0\u8DE8\u8D8A"
      },
      {
        id: 80,
        name: "\u4E2D\u56FD\u7279\u8272\u793E\u4F1A\u4E3B\u4E49\u8FDB\u5165\u65B0\u65F6\u4EE3"
      },
      {
        id: 81,
        name: "\u79EF\u6781\u5E94\u5BF92008\u5E74\u56FD\u9645\u91D1\u878D\u5371\u673A\u51B2\u51FB"
      },
      {
        id: 82,
        name: "\u52A0\u5FEB\u63A8\u8FDB\u4EE5\u6539\u5584\u6C11\u751F\u4E3A\u91CD\u70B9\u7684\u793E\u4F1A\u5EFA\u8BBE"
      },
      {
        id: 83,
        name: "\u9093\u5C0F\u5E73\u5357\u65B9\u8C08\u8BDD\u7684\u4E3B\u8981\u5185\u5BB9"
      },
      {
        id: 84,
        name: "\u52A0\u5FEB\u5EFA\u7ACB\u793E\u4F1A\u4E3B\u4E49\u5E02\u573A\u7ECF\u6D4E\u4F53\u5236"
      },
      {
        id: 85,
        name: "\u6C11\u751F\u4E8B\u4E1A\u84EC\u52C3\u53D1\u5C55"
      },
      {
        id: 86,
        name: "\u591A\u515A\u5408\u4F5C\u548C\u653F\u6CBB\u534F\u5546\u5236\u5EA6\u7684\u65B0\u53D1\u5C55"
      },
      {
        id: 87,
        name: "\u59CB\u7EC8\u4E0D\u6E1D\u8D70\u548C\u5E73\u53D1\u5C55\u9053\u8DEF"
      },
      {
        id: 88,
        name: "\u65B0\u4E2D\u56FD\u7684\u6210\u7ACB"
      },
      {
        id: 89,
        name: "\u6539\u9769\u5F00\u653E\u548C\u73B0\u4EE3\u5316\u5EFA\u8BBE\u7684\u65B0\u5C40\u9762\uFF08\u4E0A\uFF09 \u4E2D\u5171\u5341\u4E8C\u5927"
      },
      {
        id: 90,
        name: "\u7F51\u7EDC\u7EFC\u5408\u6CBB\u7406\u4F53\u7CFB"
      },
      {
        id: 91,
        name: "\u5F00\u53D1\u5F00\u653E\u6D66\u4E1C"
      },
      {
        id: 92,
        name: "\u65B0\u65F6\u4EE3\u4E2D\u56FD\u7279\u8272\u793E\u4F1A\u4E3B\u4E49\u7684\u6218\u7565\u5B89\u6392"
      },
      {
        id: 93,
        name: "\u9093\u5C0F\u5E73\u5357\u65B9\u8C08\u8BDD\u7684\u4E3B\u8981\u5185\u5BB9 \u9093\u5C0F\u5E73\u5357\u65B9\u8C08\u8BDD\u7684\u91CD\u5927\u610F\u4E49"
      },
      {
        id: 94,
        name: "\u201C\u5F15\u8FDB\u6765\u201D\u548C\u201C\u8D70\u51FA\u53BB\u201D\u6218\u7565"
      },
      {
        id: 95,
        name: "\u201C\u4E00\u4E94\u201D\u8BA1\u5212\u7684\u5236\u5B9A\u4E0E\u5B9E\u65BD"
      },
      {
        id: 96,
        name: "\u5168\u9762\u5EFA\u8BBE\u5C0F\u5EB7\u793E\u4F1A\u7684\u65B0\u8981\u6C42"
      },
      {
        id: 97,
        name: "\u786E\u7ACB\u65B0\u4E2D\u56FD\u7684\u5916\u4EA4\u65B9\u9488"
      },
      {
        id: 98,
        name: "\u4E24\u5CB8\u9886\u5BFC\u4EBA\u5386\u53F2\u6027\u4F1A\u6664"
      },
      {
        id: 99,
        name: "\u8DE8\u4E16\u7EAA\u53D1\u5C55\u6218\u7565\u7684\u5236\u5B9A\u4E0E\u5B9E\u65BD"
      },
      {
        id: 100,
        name: "\u515A\u7684\u4E8C\u5341\u5927\u7684\u53EC\u5F00\u548C\u4EE5\u4E2D\u56FD\u5F0F\u73B0\u4EE3\u5316\u5168\u9762\u63A8\u8FDB\u4E2D\u534E\u6C11\u65CF\u4F1F\u5927\u590D\u5174"
      },
      {
        id: 101,
        name: "\u56FD\u5BB6\u5BAA\u6CD5\u65E5"
      },
      {
        id: 102,
        name: "\u8D2F\u5F7B\u65B0\u53D1\u5C55\u7406\u5FF5\u4E0E\u63A8\u52A8\u9AD8\u8D28\u91CF\u53D1\u5C55"
      },
      {
        id: 103,
        name: "\u65B0\u65F6\u4EE3\u7684\u594B\u6597\u76EE\u6807\u4E0E\u5168\u9762\u5EFA\u6210\u5C0F\u5EB7\u793E\u4F1A\u7684\u6218\u7565\u90E8\u7F72 \u4E2D\u5171\u5341\u516B\u5927"
      },
      {
        id: 104,
        name: "\u628A\u63E1\u65B0\u53D1\u5C55\u9636\u6BB5\u3001\u8D2F\u5F7B\u65B0\u53D1\u5C55\u7406\u5FF5\u3001\u6784\u5EFA\u65B0\u53D1\u5C55\u683C\u5C40\u3001\u63A8\u52A8\u9AD8\u8D28\u91CF\u53D1\u5C55"
      },
      {
        id: 105,
        name: "\u515A\u548C\u56FD\u5BB6\u5DE5\u4F5C\u91CD\u70B9\u8F6C\u79FB\u4E0E\u6539\u9769\u5F00\u653E\u8D77\u6B65 \u4E2D\u5171\u5341\u4E00\u5C4A\u4E09\u4E2D\u5168\u4F1A\u5F00\u542F\u6539\u9769\u5F00\u653E\u5386\u53F2\u65B0\u65F6\u671F"
      },
      {
        id: 106,
        name: "\u4F9B\u7ED9\u4FA7\u7ED3\u6784\u6027\u6539\u9769"
      },
      {
        id: 107,
        name: "\u4FC3\u8FDB\u533A\u57DF\u3001\u57CE\u4E61\u534F\u8C03\u53D1\u5C55"
      },
      {
        id: 108,
        name: "\u4E2D\u5171\u5341\u516B\u5927"
      },
      {
        id: 109,
        name: "\u53D1\u5C55\u7A33\u5B9A\u7684\u5927\u56FD\u5173\u7CFB"
      },
      {
        id: 110,
        name: "\u4FDD\u6301\u6E2F\u6FB3\u7E41\u8363\u7A33\u5B9A\u4E0E\u7956\u56FD\u7EDF\u4E00\u8FDB\u7A0B\u7684\u63A8\u8FDB \u201C\u4E09\u4E2A\u4E0D\u53D8"
      },
      {
        id: 111,
        name: "\u8FDB\u884C\u571F\u5730\u6539\u9769\uFF0C\u5E9F\u9664\u5C01\u5EFA\u571F\u5730\u5236\u5EA6"
      },
      {
        id: 112,
        name: "\u6062\u590D\u5BF9\u6FB3\u95E8\u884C\u4F7F\u4E3B\u6743"
      },
      {
        id: 113,
        name: "\u8FDB\u884C\u6C11\u4E3B\u6539\u9769\uFF0C\u6E05\u9664\u65E7\u793E\u4F1A\u9057\u6BD2"
      },
      {
        id: 114,
        name: "\u7A33\u5B9A\u7269\u4EF7\u4E0E\u7EDF\u4E00\u8D22\u7ECF\u5DE5\u4F5C"
      },
      {
        id: 115,
        name: "\u8131\u8D2B\u653B\u575A \u6D88\u9664\u7EDD\u5BF9\u8D2B\u56F0"
      },
      {
        id: 116,
        name: "\u603B\u4F53\u56FD\u5BB6\u5B89\u5168\u89C2"
      },
      {
        id: 117,
        name: "\u65B0\u751F\u4EBA\u6C11\u653F\u6743\u7684\u5DE9\u56FA"
      },
      {
        id: 118,
        name: "\u63D0\u51FA\u5168\u9762\u5EFA\u8BBE\u5C0F\u5EB7\u793E\u4F1A\u7684\u7EB2\u9886"
      },
      {
        id: 119,
        name: "\u6062\u590D\u5BF9\u9999\u6E2F\u884C\u4F7F\u4E3B\u6743"
      },
      {
        id: 120,
        name: "\u8FDB\u4E00\u6B65\u5168\u9762\u6DF1\u5316\u6539\u9769\u7684\u603B\u76EE\u6807"
      },
      {
        id: 121,
        name: "\u8FDB\u4E00\u6B65\u5168\u9762\u6DF1\u5316\u6539\u9769\u3001\u63A8\u8FDB\u4E2D\u56FD\u5F0F\u73B0\u4EE3\u5316\u7684\u91CD\u5927\u610F\u4E49"
      },
      {
        id: 122,
        name: "\u4F17\u5FD7\u6210\u57CE\u6218\u80DC\u4E25\u91CD\u81EA\u7136\u707E\u5BB3"
      },
      {
        id: 123,
        name: "\u79EF\u6781\u7A33\u59A5\u63A8\u8FDB\u6C11\u4E3B\u6CD5\u6CBB\u5EFA\u8BBE"
      },
      {
        id: 124,
        name: "\u4E2D\u5171\u5341\u4E09\u5927\u5BF9\u515A\u7684\u5EFA\u8BBE\u5168\u9762\u90E8\u7F72 \u63A8\u8FDB\u9886\u5BFC\u5236\u5EA6\u548C\u4F53\u5236\u7684\u6539\u9769"
      },
      {
        id: 125,
        name: "\u575A\u6301\u5728\u53D1\u5C55\u4E2D\u4FDD\u969C\u548C\u6539\u5584\u6C11\u751F"
      },
      {
        id: 126,
        name: "\u751F\u6001\u6587\u660E\u5236\u5EA6\u4F53\u7CFB"
      },
      {
        id: 127,
        name: "\u6CD5\u6CBB\u4E2D\u56FD"
      },
      {
        id: 128,
        name: "\u786E\u7ACB\u793E\u4F1A\u4E3B\u4E49\u5E02\u573A\u7ECF\u6D4E\u4F53\u5236\u6539\u9769\u76EE\u6807"
      }
    ],
    contributor: "\u660E\u77E5",
    source: "\u5B66\u4E60\u901A\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-b4277e8542be5cef850cc9cf939a28d5",
    name: "\u7EA2\u8272\u65C5\u6E38\u4E0E\u6587\u5316\u4F20\u627F",
    shortName: "\u7EA2\u8272\u65C5\u6E38\u4E0E\u6587\u5316\u4F20\u627F",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 327 \u9053\u9898",
    file: "community-b4277e8542be5cef850cc9cf939a28d5.json",
    questionCount: 327,
    lectures: [
      {
        id: 1,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E00\uFF09"
      },
      {
        id: 2,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E09\uFF09"
      },
      {
        id: 3,
        name: "\u65E5\u672C\u5BF9\u4E2D\u56FD\u7684\u4FB5\u7565\u53CA\u5728\u534E\u66B4\u884C\uFF08\u4E09\uFF09"
      },
      {
        id: 4,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 5,
        name: "\u4E94\u56DB\u8FD0\u52A8\u7206\u53D1\u7684\u539F\u56E0\uFF08\u4E8C\uFF09"
      },
      {
        id: 6,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E8C\uFF09"
      },
      {
        id: 7,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E03\uFF09"
      },
      {
        id: 8,
        name: "\u571F\u5730\u9769\u547D\u6218\u4E89\u7684\u5174\u8D77\uFF08\u4E00\uFF09"
      },
      {
        id: 9,
        name: "\u65E9\u671F\u63A2\u7D22\u7684\u79EF\u6781\u8FDB\u5C55\uFF08\u4E00\uFF09"
      },
      {
        id: 10,
        name: "\u7EDF\u4E00\u8D27\u5E01 \u5EFA\u8BBE\u57FA\u7840 \u4E3A\u6218\u4E89\u505A\u51C6\u5907"
      },
      {
        id: 11,
        name: "\u5DE5\u4E1A\u5316\u7684\u4EFB\u52A1\u548C\u53D1\u5C55\u9053\u8DEF\uFF08\u4E00\uFF09"
      },
      {
        id: 12,
        name: "\u8FC7\u6E21\u65F6\u671F\u603B\u8DEF\u7EBF\u53CD\u6620\u4E86\u5386\u53F2\u7684\u5FC5\u7136\u6027(\u4E00)"
      },
      {
        id: 13,
        name: "\u6C34\u4E73\u4EA4\u878D \u8C31\u5199\u67A3\u56ED\u60C5 \u4E0A"
      },
      {
        id: 14,
        name: "\u56FD\u6C11\u9769\u547D\u610F\u4E49\u3001\u5931\u8D25\u539F\u56E0\u4E0E\u7ECF\u9A8C\u6559\u8BAD\uFF08\u4E00\uFF09"
      },
      {
        id: 15,
        name: "\u4E2D\u56FD\u5DE5\u519C\u7EA2\u519B\u5F00\u59CB\u957F\u5F81"
      },
      {
        id: 16,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E8C\uFF09"
      },
      {
        id: 17,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u7684\u81EA\u8EAB\u5EFA\u8BBE"
      },
      {
        id: 18,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E09\uFF09"
      },
      {
        id: 19,
        name: "\u4E94\u56DB\u8FD0\u52A8\u7684\u53D1\u5C55\u8FC7\u7A0B\u4E0E\u53D1\u626C\u4E94\u56DB\u7CBE\u795E"
      },
      {
        id: 20,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E8C\uFF09"
      },
      {
        id: 21,
        name: "\u56FD\u6C11\u9769\u547D\u4E0E\u56FD\u5171\u5408\u4F5C\u7684\u5EFA\u7ACB"
      },
      {
        id: 22,
        name: "\u6562\u4E8E\u6597\u4E89 \u6562\u4E8E\u80DC\u5229 \u628A\u9769\u547D\u8FDB\u884C\u5230\u5E95\uFF08\u4E00\uFF09"
      },
      {
        id: 23,
        name: "\u820D\u5C0F\u535A\u5927 \u8BA1\u51FA\u738B\u5BB6\u576A"
      },
      {
        id: 24,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u5728\u5168\u56FD\u7EDF\u6CBB\u7684\u786E\u7ACB\uFF08\u4E00\uFF09"
      },
      {
        id: 25,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E00\uFF09"
      },
      {
        id: 26,
        name: "\u571F\u5730\u9769\u547D\u6218\u4E89\u7684\u5174\u8D77\uFF08\u4E8C\uFF09"
      },
      {
        id: 27,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u5728\u5168\u56FD\u7EDF\u6CBB\u7684\u786E\u7ACB\uFF08\u4E8C\uFF09"
      },
      {
        id: 28,
        name: "\u5927\u9769\u547D\u4E2D\u7684\u4E2D\u56FD\u5171\u4EA7\u515A"
      },
      {
        id: 29,
        name: "\u201C\u7B2C\u4E8C\u6B21\u7ED3\u5408\u201D\u601D\u60F3\u7684\u63D0\u51FA\uFF08\u4E00\uFF09"
      },
      {
        id: 30,
        name: "\u9075\u4E49\u4F1A\u8BAE"
      },
      {
        id: 31,
        name: "\u7EA2\u519B\u957F\u5F81\u7684\u80DC\u5229"
      },
      {
        id: 32,
        name: "\u65E5\u672C\u5BF9\u4E2D\u56FD\u7684\u4FB5\u7565\u53CA\u5728\u534E\u66B4\u884C\uFF08\u4E8C\uFF09"
      },
      {
        id: 33,
        name: "\u519B\u6C11\u56E2\u7ED3\u4E00\u5BB6\u4EB2"
      },
      {
        id: 34,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E00\uFF09"
      },
      {
        id: 35,
        name: "\u4E94\u56DB\u8FD0\u52A8\u7206\u53D1\u7684\u539F\u56E0\uFF08\u4E00\uFF09"
      },
      {
        id: 36,
        name: "\u72F1\u4E2D\u4E4B\u96BE \u4E0A"
      },
      {
        id: 37,
        name: "\u8FC7\u6E21\u65F6\u671F\u603B\u8DEF\u7EBF\u53CD\u6620\u4E86\u5386\u53F2\u7684\u5FC5\u7136\u6027(\u4E8C)"
      },
      {
        id: 38,
        name: "\u5175\u9A6C\u672A\u52A8 \u7CAE\u8349\u5148\u884C \u57FA\u7840\u5148\u5174"
      },
      {
        id: 39,
        name: "\u5728\u70C8\u706B\u4E2D\u6C38\u751F \u4E0A"
      },
      {
        id: 40,
        name: "\u56FD\u6C11\u9769\u547D\u610F\u4E49\u3001\u5931\u8D25\u539F\u56E0\u4E0E\u7ECF\u9A8C\u6559\u8BAD\uFF08\u4E8C\uFF09"
      },
      {
        id: 41,
        name: "\u5DE5\u4E1A\u5316\u7684\u4EFB\u52A1\u548C\u53D1\u5C55\u9053\u8DEF\uFF08\u4E8C\uFF09"
      },
      {
        id: 42,
        name: "\u5173\u4E8E\u6297\u65E5\u6218\u4E89\u7684\u9886\u5BFC\u6743\u95EE\u9898"
      },
      {
        id: 43,
        name: "\u6562\u4E8E\u6597\u4E89 \u6562\u4E8E\u80DC\u5229 \u628A\u9769\u547D\u8FDB\u884C\u5230\u5E95\uFF08\u4E8C\uFF09"
      },
      {
        id: 44,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u516D\uFF09"
      },
      {
        id: 45,
        name: "\u6C34\u4E73\u4EA4\u878D \u8C31\u5199\u67A3\u56ED\u60C5 \u4E0B"
      },
      {
        id: 46,
        name: "\u897F\u67CF\u5761\u7CBE\u795E"
      },
      {
        id: 47,
        name: "\u8D70\u8FDB\u5FC3\u4E2D\u7684\u5723\u5730\u2014\u2014\u897F\u67CF\u5761"
      },
      {
        id: 48,
        name: "\u7EA2\u5CA9\u7CBE\u795E \u6C38\u653E\u5149\u8292"
      },
      {
        id: 49,
        name: "\u8D76\u8003\u6C38\u8FDC\u5728\u8DEF\u4E0A"
      },
      {
        id: 50,
        name: "\u5EF6\u5B89\u7CBE\u795E \u5386\u4E45\u5F25\u65B0"
      },
      {
        id: 51,
        name: "\u5728\u70C8\u706B\u4E2D\u6C38\u751F \u4E0B"
      },
      {
        id: 52,
        name: "\u72F1\u4E2D\u4E4B\u96BE \u4E0B"
      }
    ],
    contributor: "W",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-18ce976f4ac4c74170852a4dacab6550",
    name: "\u540D\u4FA6\u63A2\u67EF\u5357\u4E0E\u79D1\u5B66\u63A2\u79D8",
    shortName: "\u540D\u4FA6\u63A2\u67EF\u5357\u4E0E\u79D1\u5B66\u63A2\u79D8",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 247 \u9053\u9898",
    file: "community-18ce976f4ac4c74170852a4dacab6550.json",
    questionCount: 247,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      }
    ],
    contributor: "\u65E9\u70B9\u7761\u89C9",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-561b4326195c4886864216cb2961efb9",
    name: "\u4E2D\u56FD\u9053\u8DEF\u7684\u7ECF\u6D4E\u89E3\u91CA",
    shortName: "\u4E2D\u56FD\u9053\u8DEF\u7684\u7ECF\u6D4E\u89E3\u91CA",
    category: "\u516C\u5171\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 337 \u9053\u9898",
    file: "community-561b4326195c4886864216cb2961efb9.json",
    questionCount: 337,
    lectures: [
      {
        id: 1,
        name: "\u627F\u5305\u5236\u4E3A\u4F55\u6709\u6548\uFF08\u4E0B\uFF09"
      },
      {
        id: 2,
        name: "\u9A6C\u514B\u601D\u7684\u542F\u793A"
      },
      {
        id: 3,
        name: "\u5F52\u7EB3\u4E0E\u5C0F\u7ED3\uFF08\u4E0A\uFF09\uFF1A\u754C\u5206\u4EA7\u6743\u7684\u610F\u4E49"
      },
      {
        id: 4,
        name: "\u5982\u4F55\u8BC4\u4EF7\u7279\u533A"
      },
      {
        id: 5,
        name: "\u524D\u4E24\u4E2A\u8F6C\u578B\u80CC\u666F\u56DE\u987E"
      },
      {
        id: 6,
        name: "\u80CC\u666F\uFF08\u4E0A\uFF09\uFF1A\u4E16\u754C\u7ECF\u6D4E\u548C\u8D38\u6613"
      },
      {
        id: 7,
        name: "\u673A\u5236\u7684\u6709\u6548\u8BBE\u8BA1"
      },
      {
        id: 8,
        name: "\u6D41\u52A8\u6027\u7684\u201C\u519C\u6C11\u5DE5\u793E\u4F1A\u201D\u53CA\u4EBA\u53E3\u7EA2\u5229\u5012U\u578B\u66F2\u7EBF"
      },
      {
        id: 9,
        name: "\u4EBA\u6C11\u516C\u793E\u5236\u4E0B\u7684\u519C\u4E1A\u7EC4\u7EC7\u5F62\u5F0F"
      },
      {
        id: 10,
        name: "\u4E3A\u4F55\u4F1A\u6709\u201C\u5173\u53E3\u201D"
      },
      {
        id: 11,
        name: "\u653E\u677E\u8BA1\u5212\u7EA6\u675F\uFF0C\u4E2D\u592E\u4E0E\u5730\u65B9\u5206\u6743"
      },
      {
        id: 12,
        name: "\u7ED3\u6784"
      },
      {
        id: 13,
        name: "\u4EBA\u53E3\u7EA2\u5229\u3001\u6539\u9769\u548C\u5168\u7403\u5316"
      },
      {
        id: 14,
        name: "\u5173\u4E8E\u81EA\u5229"
      },
      {
        id: 15,
        name: "\u57CE\u5E02\u4E0E\u4F01\u4E1A"
      },
      {
        id: 16,
        name: "\u4EA4\u6613\u6548\u7387\u4E0E\u4EA4\u6613\u8D39\u7528"
      },
      {
        id: 17,
        name: "\u5982\u4F55\u7528\u7ECF\u6D4E\u5B66\u601D\u8003\u95EE\u9898"
      },
      {
        id: 18,
        name: "\u4ECE\u571F\u5730\u79C1\u6709\u5316\u5230\u516C\u793E\u5236"
      },
      {
        id: 19,
        name: "\u4EA7\u4E1A\u7ED3\u6784\u7684\u5206\u7C7B"
      },
      {
        id: 20,
        name: "\u501F\u52A9\u6539\u9769\u7684\u7ED3\u6784\u8C03\u6574"
      },
      {
        id: 21,
        name: "\u793E\u4F1A\u6210\u672C\u95EE\u9898\u7684\u7ECF\u6D4E\u5B66\u5206\u6790"
      },
      {
        id: 22,
        name: "\u4E94\u4E2A\u95EE\u9898\u7684\u63D0\u51FA"
      },
      {
        id: 23,
        name: "\u201C\u5077\u61D2\u201D\u7684\u7ECF\u6D4E\u5B66\u91CA\u4E49"
      },
      {
        id: 24,
        name: "\u65B0\u578B\u5065\u5EB7\u4EA7\u4E1A"
      },
      {
        id: 25,
        name: "\u5168\u9762\u4F9D\u6CD5\u6CBB\u56FD"
      },
      {
        id: 26,
        name: "\u7ECF\u6D4E\u5B66\u89E3\u8BFB\u4E2D\u56FD\u7684\u5B8F\u89C2\u884C\u4E3A"
      },
      {
        id: 27,
        name: "\u793E\u4F1A\u57FA\u672C\u4EF7\u503C\u504F\u79FB"
      },
      {
        id: 28,
        name: "\u4E2D\u592E\u96C6\u6743\u4F53\u5236\u7684\u4E24\u5927\u5F0A\u7AEF"
      },
      {
        id: 29,
        name: "\u6848\u4F8B\uFF08\u4E0B\uFF09\uFF1A\u517B\u725B\u8005\u4E0E\u9EA6\u519C"
      },
      {
        id: 30,
        name: "\u8981\u7D20\u6D41\u52A8\u4E0E\u4E00\u4F53\u5316\u7684\u51B2\u7A81"
      },
      {
        id: 31,
        name: "\u81EA\u7136\u914D\u7F6E"
      },
      {
        id: 32,
        name: "\u73B0\u4EE3\u7EFC\u5408\u670D\u52A1\u4E1A"
      },
      {
        id: 33,
        name: "\u56DE\u987E\u4E0E\u5F15\u8A00\uFF08\u4E0A\uFF09"
      },
      {
        id: 34,
        name: "\u4ECE\u9AD8\u589E\u957F\u5230\u9AD8\u8D28\u91CF\u7684\u201C\u5173\u53E3\u201D"
      },
      {
        id: 35,
        name: "\u5E02\u573A\u7ECF\u6D4E\u4E0B\u7684\u8D44\u6E90\u914D\u7F6E"
      },
      {
        id: 36,
        name: "\u7406\u89E3\u201C\u4EBA\u7C7B\u547D\u8FD0\u5171\u540C\u4F53\u201D"
      },
      {
        id: 37,
        name: "\u5BF9\u4EA7\u4E1A\u5212\u5206\u7684\u8FDB\u4E00\u6B65\u8865\u5145"
      },
      {
        id: 38,
        name: "\u7ECF\u6D4E\u5B66\u89C6\u89D2\u4E0B\u7684\u4E2D\u56FD\u653F\u7B56\u95EE\u9898"
      },
      {
        id: 39,
        name: "\u5730\u65B9\u4E3B\u4E49\u4E0E\u793E\u4F1A\u5E73\u8861\u7684\u51B2\u7A81"
      },
      {
        id: 40,
        name: "\u4E3A\u4F55\u9881\u5E03\u79C1\u6709\u5316\u7684\u300A\u571F\u5730\u6539\u9769\u6CD5\u5927\u7EB2\u300B"
      },
      {
        id: 41,
        name: "\u8FDB\u4E00\u6B65\u7684\u89E3\u91CA\u548C\u5B9E\u8DF5\uFF08\u4E0A\uFF09"
      },
      {
        id: 42,
        name: "\u79C1\u4EBA\u54C1\u4E0E\u57FA\u672C\u516C\u5171\u54C1\u7684\u4F9B\u7ED9\u4E0D\u5E73\u8861"
      },
      {
        id: 43,
        name: "\u77ED\u7F3A\u7684\u4FE1\u53F7\uFF1A\u914D\u989D\u5236"
      },
      {
        id: 44,
        name: "\u5185\u751F\u4EA4\u6613\u8D39\u7528\u4E0E\u4EA7\u6743\u4FDD\u62A4"
      },
      {
        id: 45,
        name: "\u516C\u793E\u5236\u4E3A\u4F55\u89E3\u4F53\u548C\u5B66\u754C\u4E89\u8BAE"
      },
      {
        id: 46,
        name: "\u7CAE\u98DF\u5B89\u5168\u3001\u51CF\u8D1F\u8FD8\u662F\u589E\u6536"
      },
      {
        id: 47,
        name: "\u4EA7\u4E1A\u7ED3\u6784\u5931\u8861\u4E0E\u521D\u6B65\u7684\u8C03\u6574"
      },
      {
        id: 48,
        name: "\u6848\u4F8B\uFF08\u4E0A\uFF09\uFF1A\u767E\u4EBA\u9010\u5154"
      },
      {
        id: 49,
        name: "\u4F9B\u7ED9\u4FA7\u6539\u9769\u3001\u57F9\u80B2\u57CE\u5E02\u7FA4\u3001\u5F3A\u5316\u5FAE\u89C2\u4E3B\u4F53"
      },
      {
        id: 50,
        name: "\u521D\u7EA7\u793E\u6548\u7387\u5206\u6790"
      },
      {
        id: 51,
        name: "\u8FDB\u4E00\u6B65\u7684\u89E3\u91CA\u548C\u5B9E\u8DF5\uFF08\u4E0B\uFF09"
      },
      {
        id: 52,
        name: "\u5E02\u573A\u914D\u7F6E\uFF08\u4E0A\uFF09"
      },
      {
        id: 53,
        name: "\u5236\u5EA6\u7684\u7ECF\u6D4E\u5B66\u4F5C\u7528\uFF08\u4E0A\uFF09"
      },
      {
        id: 54,
        name: "\u529F\u5229\u4E3B\u4E49\u80CC\u666F\u4E0B\u7684\u591A\u5143\u793E\u4F1A\u4EF7\u503C"
      },
      {
        id: 55,
        name: "\u4E0D\u5E73\u8861\u53D1\u5C55\u6A21\u5F0F\u7684\u9009\u62E9"
      },
      {
        id: 56,
        name: "\u5931\u4FE1\u7684\u6210\u672C"
      },
      {
        id: 57,
        name: "\u519C\u6751\u4E0E\u519C\u4E1A"
      },
      {
        id: 58,
        name: "\u6C11\u56FD\u540E\u671F\u91CD\u5DE5\u4E1A\u9053\u8DEF\u5931\u8D25"
      },
      {
        id: 59,
        name: "\u8BA1\u5212\u914D\u7F6E"
      },
      {
        id: 60,
        name: "\u91CD\u5DE5\u4E1A\u5316\u4E0E\u4E2D\u592E\u96C6\u6743\u4F53\u5236\u7684\u5B9E\u9A8C"
      },
      {
        id: 61,
        name: "\u6848\u4F8B\uFF08\u4E0B\uFF09\uFF1A\u533B\u60A3\u5173\u7CFB"
      },
      {
        id: 62,
        name: "\u201C\u4E09\u519C\u95EE\u9898\u201D\u5BF9\u7406\u89E3\u6211\u56FD\u7ECF\u6D4E\u7684\u91CD\u8981\u6027"
      },
      {
        id: 63,
        name: "\u5E02\u573A\u914D\u7F6E\uFF08\u4E0B\uFF09"
      },
      {
        id: 64,
        name: "\u8D44\u6E90\u6709\u6548\u914D\u7F6E\u7684\u5FC5\u8981\u6027"
      },
      {
        id: 65,
        name: "\u5F52\u7EB3\u4E0E\u5C0F\u7ED3\uFF08\u4E0B\uFF09\uFF1A\u4F01\u4E1A\u751F\u547D\u66F2\u7EBF"
      },
      {
        id: 66,
        name: "\u56DE\u987E\u4E0E\u5F15\u8A00\uFF08\u4E0B\uFF09"
      },
      {
        id: 67,
        name: "\u7ECF\u6D4E\u5B66\u7684\u7EC8\u6781\u4F7F\u547D\uFF1A\u6700\u4F18\u5B89\u6392"
      },
      {
        id: 68,
        name: "\u627F\u5305\u5236\u4E3A\u4F55\u6709\u6548\uFF08\u4E0A\uFF09"
      },
      {
        id: 69,
        name: "\u73AF\u5883\u4EA7\u4E1A"
      },
      {
        id: 70,
        name: "\u519C\u5730\u7684\u201C\u4E09\u6743\u5206\u7F6E\u201D"
      },
      {
        id: 71,
        name: "\u5236\u5EA6\u7684\u7ECF\u6D4E\u5B66\u4F5C\u7528\uFF08\u4E0B\uFF09"
      },
      {
        id: 72,
        name: "\u5730\u4EA7\u7ECF\u6D4E\u3001\u653F\u5E9C\u4E3B\u5BFC"
      },
      {
        id: 73,
        name: "\u5F15\u8A00\uFF1A\u6211\u56FD\u6539\u9769\u548C\u53D1\u5C55\u7684\u903B\u8F91"
      },
      {
        id: 74,
        name: "\u4FE1\u7528\u3001\u5112\u5B66\u4F26\u7406\u4E0E\u5546\u4E1A\u4F26\u7406"
      },
      {
        id: 75,
        name: "\u6069\u683C\u65AF\u7684\u8D21\u732E"
      },
      {
        id: 76,
        name: "\u6551\u4EA1\u591A\u4E8E\u542F\u8499"
      },
      {
        id: 77,
        name: "\u5E02\u573A\u7ECF\u6D4E\u5E26\u6765\u7684\u51B2\u51FB\uFF1A\u6848\u4F8B\uFF08\u4E0A\uFF09"
      },
      {
        id: 78,
        name: "\u6848\u4F8B\uFF08\u4E0A\uFF09\uFF1A\u201C\u4E09\u9E7F\u5976\u7C89\u201D\u4E8B\u4EF6"
      },
      {
        id: 79,
        name: "\u627F\u5305\u5236\u4E3A\u4F55\u7559\u4E0D\u4F4F\u519C\u6C11"
      },
      {
        id: 80,
        name: "\u8270\u96BE\u75DB\u82E6\u7684\u9009\u62E9\uFF08\u4E0A\uFF09"
      },
      {
        id: 81,
        name: "\u5FAE\u89C2\u4E0E\u5236\u5EA6"
      },
      {
        id: 82,
        name: "\u91CF\u5B50\u901A\u4FE1"
      },
      {
        id: 83,
        name: "\u4EBA\u6C11\u516C\u793E\u6548\u7387\u5206\u6790"
      },
      {
        id: 84,
        name: "\u603B\u91CF"
      },
      {
        id: 85,
        name: "\u4F55\u4E3A\u7279\u533A"
      },
      {
        id: 86,
        name: "\u65B0\u578B\u88C5\u5907\u5236\u9020\u4E0E\u667A\u80FD\u5316\u5236\u9020"
      },
      {
        id: 87,
        name: "\u7528\u201C\u5927\u5386\u53F2\u89C2\u201D\u770B\u5F53\u4EE3\u4E2D\u56FD\u793E\u4F1A\u8F6C\u578B"
      },
      {
        id: 88,
        name: "\u7ECF\u6D4E\u5B66\u7684\u4E09\u4E2A\u57FA\u672C\u7EF4\u5EA6\uFF08\u4E0B\uFF09"
      },
      {
        id: 89,
        name: "\u62D3\u5C55\u601D\u8003\u7684\u65B9\u5411"
      },
      {
        id: 90,
        name: "\u571F\u5730\u7684\u91CD\u8981\u6027"
      },
      {
        id: 91,
        name: "\u516C\u6743\u529B\u5BFC\u81F4\u7684\u793E\u4F1A\u8FD0\u884C\u6210\u672C\u95EE\u9898"
      },
      {
        id: 92,
        name: "\u201C\u65B0\u7ECF\u6D4E\u201D\u7684\u7531\u6765\u548C\u98A0\u8986\u6027\u521B\u65B0"
      },
      {
        id: 93,
        name: "\u8270\u96BE\u75DB\u82E6\u7684\u9009\u62E9\uFF08\u4E0B\uFF09"
      },
      {
        id: 94,
        name: "\u56FD\u6C11\u6559\u80B2\u4E2D\u7684\u6709\u6548\u914D\u7F6E"
      },
      {
        id: 95,
        name: "\u80CC\u666F\uFF08\u4E0B\uFF09\uFF1A\u56FD\u5185\u53D1\u5C55\u4E0D\u5E73\u8861\u56E0\u7D20"
      },
      {
        id: 96,
        name: "\u793E\u4F1A\u6CBB\u7406\u4F53\u7CFB\u6539\u9769\u7684\u6EDE\u540E"
      },
      {
        id: 97,
        name: "\u7ECF\u6D4E\u5B66\u7684\u4E09\u4E2A\u57FA\u672C\u7EF4\u5EA6\uFF08\u4E0A\uFF09"
      },
      {
        id: 98,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 99,
        name: "\u65B0\u52A8\u529B\u8F66\u4EE5\u53CA\u914D\u5957\u4F53\u7CFB"
      },
      {
        id: 100,
        name: "\u5DE5\u519C\u4E1A\u5728\u79EF\u7D2F\u4E0A\u7684\u53D6\u820D"
      },
      {
        id: 101,
        name: "\u65B0\u6750\u6599\u4E0E\u73AF\u5883\u4EA7\u4E1A"
      },
      {
        id: 102,
        name: "\u5E02\u573A\u7ECF\u6D4E\u5E26\u6765\u7684\u51B2\u51FB\uFF1A\u6848\u4F8B\uFF08\u4E0B\uFF09"
      },
      {
        id: 103,
        name: "\u5148\u8FDB\u519C\u4E1A"
      }
    ],
    contributor: "kreouu",
    source: "\u5B66\u4E60\u901A 2026\u79CB",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  },
  {
    id: "community-1ea90bc7b399b8f3c2a348a680e6feba",
    name: "\u65B0\u9752\u5E74\xB7\u4E60\u515A\u53F2",
    shortName: "\u65B0\u9752\u5E74\xB7\u4E60\u515A\u53F2",
    category: "\u4E13\u4E1A\u8BFE\u7A0B",
    tags: [
      "\u5B66\u4E60\u901A\u81EA\u6D4B",
      "\u793E\u533A\u8D21\u732E"
    ],
    icon: "\u{1F4DA}",
    description: "\u5B66\u4E60\u901A\u81EA\u6D4B \xB7 332 \u9053\u9898",
    file: "community-1ea90bc7b399b8f3c2a348a680e6feba.json",
    questionCount: 332,
    lectures: [
      {
        id: 1,
        name: "\u5168\u90E8\u9898\u76EE"
      },
      {
        id: 2,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E09\uFF09"
      },
      {
        id: 3,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E09\uFF09"
      },
      {
        id: 4,
        name: "\u571F\u5730\u9769\u547D\u6218\u4E89\u7684\u5174\u8D77\uFF08\u4E00\uFF09"
      },
      {
        id: 5,
        name: "\u4E2D\u56FD\u5DE5\u519C\u7EA2\u519B\u5F00\u59CB\u957F\u5F81"
      },
      {
        id: 6,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u6210\u7ACB\u7684\u5386\u53F2\u7279\u70B9\u548C\u5386\u53F2\u610F\u4E49"
      },
      {
        id: 7,
        name: "\u9A6C\u514B\u601D\u4E3B\u4E49\u5728\u4E2D\u56FD\u7684\u521D\u6B65\u4F20\u64AD\uFF08\u4E8C\uFF09"
      },
      {
        id: 8,
        name: "\u4E2D\u56FD\u6C11\u4E3B\u9769\u547D\u7EB2\u9886\u7684\u5236\u5B9A"
      },
      {
        id: 9,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E00\uFF09"
      },
      {
        id: 10,
        name: "\u4E2D\u56FD\u56FD\u6C11\u515A\u4E00\u5927\u4E0E\u56FD\u6C11\u9769\u547D\u7684\u9AD8\u6F6E\uFF08\u4E8C\uFF09"
      },
      {
        id: 11,
        name: "\u4E2D\u56FD\u65E9\u671F\u9A6C\u514B\u601D\u4E3B\u4E49\u8005\u961F\u4F0D\uFF08\u4E00\uFF09"
      },
      {
        id: 12,
        name: "\u4E2D\u56FD\u65E9\u671F\u9A6C\u514B\u601D\u4E3B\u4E49\u8005\u961F\u4F0D\uFF08\u4E8C\uFF09"
      },
      {
        id: 13,
        name: "\u56FD\u6C11\u9769\u547D\u4E0E\u56FD\u5171\u5408\u4F5C\u7684\u5EFA\u7ACB"
      },
      {
        id: 14,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u4E89\u53D6\u548C\u5E73\u6C11\u4E3B\u7684\u6597\u4E89\uFF08\u56DB\uFF09"
      },
      {
        id: 15,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E03\uFF09"
      },
      {
        id: 16,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u516D\uFF09"
      },
      {
        id: 17,
        name: "\u571F\u5730\u6539\u9769\u4E0E\u519C\u6C11\u7684\u5E7F\u6CDB\u53D1\u52A8"
      },
      {
        id: 18,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u5EFA\u7ACB\u7684\u9636\u7EA7\u57FA\u7840\u548C\u601D\u60F3\u57FA\u7840"
      },
      {
        id: 19,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E8C\uFF09"
      },
      {
        id: 20,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u56DB\uFF09"
      },
      {
        id: 21,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E09\uFF09"
      },
      {
        id: 22,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E8C\uFF09"
      },
      {
        id: 23,
        name: "\u6297\u65E5\u6C11\u65CF\u7EDF\u4E00\u6218\u7EBF\u65B9\u9488\u7684\u5EFA\u7ACB\u4E0E\u7279\u70B9\uFF08\u56DB\uFF09"
      },
      {
        id: 24,
        name: "\u5168\u56FD\u89E3\u653E\u6218\u4E89\u7684\u80DC\u5229\u53D1\u5C55"
      },
      {
        id: 25,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u7684\u65E9\u671F\u7EC4\u7EC7\u548C\u4E2D\u5171\u4E00\u5927\uFF08\u4E00\uFF09"
      },
      {
        id: 26,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E94\uFF09"
      },
      {
        id: 27,
        name: "\u6297\u65E5\u6C11\u65CF\u7EDF\u4E00\u6218\u7EBF\u65B9\u9488\u7684\u5EFA\u7ACB\u4E0E\u7279\u70B9\uFF08\u4E00\uFF09"
      },
      {
        id: 28,
        name: "\u6297\u65E5\u6C11\u65CF\u7EDF\u4E00\u6218\u7EBF\u65B9\u9488\u7684\u5EFA\u7ACB\u4E0E\u7279\u70B9\uFF08\u4E09\uFF09"
      },
      {
        id: 29,
        name: "\u56FD\u6C11\u515A\u53D1\u52A8\u5185\u6218\u548C\u89E3\u653E\u533A\u519B\u6C11\u7684\u81EA\u536B\u6218\u4E89"
      },
      {
        id: 30,
        name: "\u6297\u65E5\u6218\u4E89\u80DC\u5229\u7684\u539F\u56E0\u548C\u57FA\u672C\u7ECF\u9A8C"
      },
      {
        id: 31,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u662F\u6297\u65E5\u6218\u4E89\u7684\u4E2D\u6D41\u7825\u67F1\uFF08\u4E00\uFF09"
      },
      {
        id: 32,
        name: "\u56FD\u6C11\u9769\u547D\u610F\u4E49\u3001\u5931\u8D25\u539F\u56E0\u4E0E\u7ECF\u9A8C\u6559\u8BAD\uFF08\u4E8C\uFF09"
      },
      {
        id: 33,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u7684\u81EA\u8EAB\u5EFA\u8BBE"
      },
      {
        id: 34,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u4E89\u53D6\u548C\u5E73\u6C11\u4E3B\u7684\u6597\u4E89\uFF08\u4E09\uFF09"
      },
      {
        id: 35,
        name: "\u4E2D\u5171\u4E00\u5927\u4EE3\u8868\u7684\u4EBA\u751F\u8F68\u8FF9"
      },
      {
        id: 36,
        name: "\u6297\u65E5\u6C11\u65CF\u7EDF\u4E00\u6218\u7EBF\u65B9\u9488\u7684\u5EFA\u7ACB\u4E0E\u7279\u70B9\uFF08\u4E8C\uFF09"
      },
      {
        id: 37,
        name: "\u4E94\u56DB\u8FD0\u52A8\u7684\u53D1\u5C55\u8FC7\u7A0B\u4E0E\u53D1\u626C\u4E94\u56DB\u7CBE\u795E"
      },
      {
        id: 38,
        name: "\u9075\u4E49\u4F1A\u8BAE"
      },
      {
        id: 39,
        name: "\u7EA2\u519B\u957F\u5F81\u7684\u80DC\u5229"
      },
      {
        id: 40,
        name: "\u519C\u6751\u5305\u56F4\u57CE\u5E02\uFF0C\u6B66\u88C5\u593A\u53D6\u653F\u6743\uFF08\u4E00\uFF09"
      },
      {
        id: 41,
        name: "\u56FD\u6C11\u9769\u547D\u610F\u4E49\u3001\u5931\u8D25\u539F\u56E0\u4E0E\u7ECF\u9A8C\u6559\u8BAD\uFF08\u4E00\uFF09"
      },
      {
        id: 42,
        name: "\u5173\u4E8E\u6297\u65E5\u6218\u4E89\u7684\u9886\u5BFC\u6743\u95EE\u9898"
      },
      {
        id: 43,
        name: "\u571F\u5730\u9769\u547D\u6218\u4E89\u7684\u5174\u8D77\uFF08\u4E8C\uFF09"
      },
      {
        id: 44,
        name: "\u4E2D\u56FD\u5171\u4EA7\u515A\u7684\u65E9\u671F\u7EC4\u7EC7\u548C\u4E2D\u5171\u4E00\u5927\uFF08\u4E8C\uFF09"
      },
      {
        id: 45,
        name: "\u5927\u9769\u547D\u4E2D\u7684\u4E2D\u56FD\u5171\u4EA7\u515A"
      },
      {
        id: 46,
        name: "\u4E2D\u56FD\u653F\u5E9C\u4E3A\u4EC0\u4E48\u9AD8\u8C03\u7EAA\u5FF5\u6297\u6218\u80DC\u522970\u5468\u5E74\uFF1F\uFF08\u4E8C\uFF09"
      },
      {
        id: 47,
        name: "\u4E2D\u56FD\u653F\u5E9C\u4E3A\u4EC0\u4E48\u9AD8\u8C03\u7EAA\u5FF5\u6297\u6218\u80DC\u522970\u5468\u5E74\uFF1F\uFF08\u4E00\uFF09"
      }
    ],
    contributor: "\u6843",
    source: "\u81EA\u6D4B",
    license: "\u5141\u8BB8",
    schemaVersion: 1
  }
];

// ../hfut-quiz_cf/src/utils/communityBankContract.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var MAX_BANK_BYTES = 5e6;
var MAX_BANK_SINGLE_ROW_BYTES = 15e5;
var MAX_BANK_CHUNK_BYTES = 3e5;
var MAX_BANK_QUESTIONS = 2e3;
var COMMUNITY_SUBJECT = /^community-[a-f0-9]{32}$/;
var COMMUNITY_QUESTION = /^COMM-([a-f0-9]{32})-Q([1-9]\d*)$/;
var CATEGORIES = ["\u4E13\u4E1A\u8BFE\u7A0B", "\u516C\u5171\u8BFE\u7A0B", "\u601D\u60F3\u653F\u6CBB", "\u5176\u4ED6"];
var SOURCES = ["\u5B66\u4E60\u901A\u81EA\u6D4B", "\u96E8\u8BFE\u5802\u81EA\u6D4B", "\u8BFE\u7A0B\u4E60\u9898", "\u6155\u8BFE", "\u4E2A\u4EBA\u6574\u7406", "\u5176\u4ED6"];
var TYPES = ["single", "multiple", "judgment", "fill", "big"];
var check = /* @__PURE__ */ __name((ok, msg) => {
  if (!ok) throw Error(msg);
}, "check");
var plain = /* @__PURE__ */ __name((x, max, required = true) => {
  check(typeof x === "string" && x.length <= max, "\u6587\u672C\u7C7B\u578B\u6216\u957F\u5EA6\u4E0D\u5408\u6CD5");
  const s = x.trim();
  check(!required || s.length > 0, "\u5FC5\u586B\u5185\u5BB9\u4E3A\u7A7A");
  check(!/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s), "\u6587\u672C\u542B\u63A7\u5236\u5B57\u7B26");
  check(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b1[3-9]\d{9}\b/i.test(s), "\u7591\u4F3C\u5305\u542B\u90AE\u7BB1\u6216\u624B\u673A\u53F7\uFF0C\u8BF7\u79FB\u9664\u4E2A\u4EBA\u4FE1\u606F");
  check(!/<\/?(?:script|iframe|object|embed|img|svg|style)\b|!\[|data:image\//i.test(s), "\u6682\u4E0D\u652F\u6301\u56FE\u7247\u6216\u5D4C\u5165\u5F0F\u5185\u5BB9");
  return s;
}, "plain");
var normalize = /* @__PURE__ */ __name((s) => s.normalize("NFKC").replace(/\s+/g, "").toLowerCase(), "normalize");
function normalizeQuestion(q, index = 0) {
  const fail = /* @__PURE__ */ __name((msg) => {
    throw Error("\u7B2C " + (index + 1) + " \u9898\uFF1A" + msg);
  }, "fail");
  try {
    check(q && typeof q === "object" && !Array.isArray(q), "\u9898\u76EE\u5FC5\u987B\u662F\u5BF9\u8C61");
    check(!["image", "images", "questionImage", "imageUrl", "attachments"].some((k) => q[k]), "\u6682\u4E0D\u652F\u6301\u56FE\u7247\u9644\u4EF6\uFF0C\u8BF7\u8054\u7CFB\u7EF4\u62A4\u8005");
    const type = q.type;
    check(TYPES.includes(type), "\u4E0D\u652F\u6301\u7684\u9898\u578B");
    const question = plain(q.question, 8e3), category = plain(q.category ?? "\u5168\u90E8\u9898\u76EE", 120);
    const explanation = plain(q.explanation ?? "", 2e4, false);
    let options, rawAnswer;
    const internal = q.rawAnswer !== void 0;
    if (type === "judgment") {
      options = ["\u6B63\u786E", "\u9519\u8BEF"];
      if (internal) {
        check(Array.isArray(q.options) && q.options.length === 2 && q.options[0] === "\u6B63\u786E" && q.options[1] === "\u9519\u8BEF", "\u5224\u65AD\u9898\u9009\u9879\u987B\u4E3A\u6B63\u786E\u3001\u9519\u8BEF");
        rawAnswer = q.rawAnswer;
      } else {
        check(typeof q.answer === "boolean", "\u5224\u65AD\u9898\u7B54\u6848\u987B\u4E3A true \u6216 false");
        rawAnswer = [q.answer ? 0 : 1];
      }
    } else if (type === "fill" || type === "big") {
      const answer = internal ? Array.isArray(q.options) && q.options.length === 1 ? q.options[0] : null : q.answer;
      options = [plain(answer, 12e3)];
      check(options[0] !== "\u70B9\u51FB\u67E5\u770B\u89E3\u6790" && options[0] !== "\u6682\u65E0\u7B54\u6848", "\u7F3A\u5C11\u660E\u786E\u53C2\u8003\u7B54\u6848");
      rawAnswer = internal ? q.rawAnswer : [0];
    } else {
      check(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 8, "\u9009\u62E9\u9898\u987B\u6709 2\u20138 \u4E2A\u9009\u9879");
      options = q.options.map((x) => plain(x, 4e3));
      check(new Set(options.map(normalize)).size === options.length, "\u9009\u9879\u5185\u5BB9\u91CD\u590D");
      if (internal) rawAnswer = q.rawAnswer;
      else if (typeof q.answer === "string" && /^[A-H]+$/i.test(q.answer.trim())) rawAnswer = [...q.answer.trim().toUpperCase()].map((x) => x.charCodeAt(0) - 65);
      else if (Number.isInteger(q.answer)) rawAnswer = [q.answer];
      else rawAnswer = q.answer;
    }
    check(Array.isArray(rawAnswer) && rawAnswer.length > 0 && rawAnswer.every((a) => Number.isInteger(a) && a >= 0 && a < options.length), "\u7B54\u6848\u7F3A\u5931\u6216\u9009\u9879\u4E0B\u6807\u8D8A\u754C");
    check(new Set(rawAnswer).size === rawAnswer.length && (type === "multiple" || rawAnswer.length === 1), "\u7B54\u6848\u6570\u91CF\u4E0D\u7B26\u5408\u9898\u578B");
    return { type, question, options, rawAnswer: [...rawAnswer].sort((a, b) => a - b), category, explanation };
  } catch (e) {
    fail(e.message);
  }
}
__name(normalizeQuestion, "normalizeQuestion");
function inspectQuestions(rows) {
  check(Array.isArray(rows) && rows.length > 0 && rows.length <= MAX_BANK_QUESTIONS, "\u9898\u91CF\u987B\u4E3A 1\u2013" + MAX_BANK_QUESTIONS + " \u9053");
  const questions = rows.map(normalizeQuestion), seen = /* @__PURE__ */ new Map(), duplicates = [], conflicts = [];
  questions.forEach((q, i) => {
    const key = JSON.stringify([q.type, normalize(q.question), q.options.map(normalize).sort()]);
    const answer = JSON.stringify(q.rawAnswer.map((a) => normalize(q.options[a])).sort());
    if (seen.has(key)) {
      const old = seen.get(key);
      (old.answer === answer ? duplicates : conflicts).push([old.index + 1, i + 1]);
    } else seen.set(key, { index: i, answer });
  });
  return { questions, duplicates, conflicts, chapters: new Set(questions.map((q) => q.category)).size, missingExplanation: questions.filter((q) => !q.explanation || q.explanation === "\u6682\u65E0\u89E3\u6790").length };
}
__name(inspectQuestions, "inspectQuestions");
function normalizeGitHubProfile(value = "") {
  check(typeof value === "string" && value.length <= 100, "GitHub \u4E3B\u9875\u683C\u5F0F\u4E0D\u5408\u6CD5");
  const raw2 = value.trim();
  if (!raw2) return "";
  const m = /^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/?$/i.exec(raw2);
  check(m && !m[1].includes("--"), "\u8BF7\u8F93\u5165 https://github.com/\u7528\u6237\u540D \u683C\u5F0F\u7684 GitHub \u4E3B\u9875");
  return "https://github.com/" + m[1].toLowerCase();
}
__name(normalizeGitHubProfile, "normalizeGitHubProfile");
function validateSubmission(b) {
  check(b && b.publishConsent === true && b.hasRights === true, "\u987B\u786E\u8BA4\u5206\u4EAB\u6743\u5229\u53CA\u516C\u5F00\u6295\u7A3F\u540C\u610F");
  const name = plain(b.name, 100), source = plain(b.source, 500), license = plain(b.license, 300);
  check(!/[\r\n\t]/.test(name), "\u8BFE\u7A0B\u540D\u79F0\u987B\u4E3A\u5355\u884C\u6587\u672C");
  check(CATEGORIES.includes(b.category) && SOURCES.includes(b.sourceType), "\u8BF7\u9009\u62E9\u6709\u6548\u5206\u7C7B\u548C\u6765\u6E90");
  const contributor = plain(b.contributor ?? "", 24, false);
  check(!contributor || /^[\p{L}\p{N}_ -]{1,24}$/u.test(contributor) && !/\d{8,}/.test(contributor), "\u7F72\u540D\u4E0D\u5408\u6CD5\uFF0C\u8BF7\u4FEE\u6539\u6216\u533F\u540D\u6295\u7A3F");
  const githubProfile = normalizeGitHubProfile(b.githubProfile ?? "");
  check(!githubProfile || contributor && !/^(匿名|匿名用户|anonymous|anonymous user)$/i.test(contributor) && b.githubCoauthorConsent === true, "GitHub \u5171\u540C\u4F5C\u8005\u987B\u516C\u5F00\u7F72\u540D\u5E76\u786E\u8BA4\u672C\u4EBA\u8D26\u53F7\u53CA\u6388\u6743");
  const report2 = inspectQuestions(b.questions);
  check(!report2.conflicts.length, "\u5B58\u5728\u540C\u9898\u4E0D\u540C\u7B54\u6848\uFF0C\u8BF7\u5148\u6838\u5BF9\u7B2C " + report2.conflicts[0]?.join("\u3001") + " \u9898");
  const targetSubject = b.targetSubject ?? "";
  check(targetSubject === "" || isContributionTarget(targetSubject), "\u589E\u91CF\u6295\u7A3F\u76EE\u6807\u79D1\u76EE\u4E0D\u5408\u6CD5");
  const submission = { name, category: b.category, sourceType: b.sourceType, source, license, contributor, hasRights: true, publishConsent: true, questions: report2.questions, ...githubProfile ? { githubProfile, githubCoauthorConsent: true } : {}, ...targetSubject ? { targetSubject } : {} };
  check(new TextEncoder().encode(JSON.stringify(submission)).length <= MAX_BANK_BYTES, "\u9898\u5E93\u8D85\u8FC7 5 MB\uFF0C\u6682\u4E0D\u652F\u6301\u6295\u7A3F");
  return { submission, report: report2 };
}
__name(validateSubmission, "validateSubmission");
function communityQuestionBelongs(subject, id) {
  if (subject === "microfilm") return typeof id === "string" && /^MICROFILM-[1-9]\d*$/.test(id);
  const m = typeof id === "string" && id.match(COMMUNITY_QUESTION);
  return !!m && subject === "community-" + m[1];
}
__name(communityQuestionBelongs, "communityQuestionBelongs");

// src/community-registry.js
var url = "https://raw.githubusercontent.com/Junpgle/HFUT-QuestionBank/main/hfut-quiz_cf/src/config/community-banks.json";
var remoteIds = /* @__PURE__ */ new Set();
var expires = 0;
var pending = null;
var builtIn = new Set(community_banks_default.map((x) => x.id));
var validRegistryEntry = /* @__PURE__ */ __name((x) => !!x && (COMMUNITY_SUBJECT.test(x.id) && x.file === x.id + ".json" || x.id === "microfilm" && x.file === "microfilm.json" && x.microfilmBank === true), "validRegistryEntry");
async function registeredCommunitySubject(subject) {
  if (typeof subject !== "string") return false;
  if (builtIn.has(subject)) return true;
  if (!COMMUNITY_SUBJECT.test(subject)) return false;
  if (Date.now() >= expires) {
    if (!pending) pending = (async () => {
      try {
        const r = await fetch(url, { redirect: "error", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(4e3) });
        if (!r.ok) throw Error("registry unavailable");
        const data = await r.text();
        if (data.length > 1e6) throw Error("registry too large");
        const list = JSON.parse(data);
        if (!Array.isArray(list) || list.some((x) => !validRegistryEntry(x))) throw Error("invalid registry");
        remoteIds = new Set(list.map((x) => x.id));
        expires = Date.now() + 3e5;
      } catch {
        expires = Date.now() + 3e4;
      } finally {
        pending = null;
      }
    })();
    await pending;
  }
  return remoteIds.has(subject);
}
__name(registeredCommunitySubject, "registeredCommunitySubject");

// src/bank-contributions.js
var idPattern = /^[a-f0-9]{32}$/;
var encoder = new TextEncoder();
var send2 = /* @__PURE__ */ __name((c, data, status = 200) => {
  c.header("Cache-Control", "no-store");
  return c.json(data, status);
}, "send");
async function body(c, max = MAX_BANK_BYTES + 1e4) {
  const length = Number(c.req.header("Content-Length") || 0);
  if (length > max) throw Error("\u8BF7\u6C42\u8FC7\u5927");
  const raw2 = await c.req.text();
  if (new TextEncoder().encode(raw2).length > max) throw Error("\u8BF7\u6C42\u8FC7\u5927");
  return JSON.parse(raw2);
}
__name(body, "body");
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(sha256, "sha256");
async function buildSubmissionStorage(submission) {
  const fullPayload = JSON.stringify(submission), payloadBytes = encoder.encode(fullPayload).length;
  if (payloadBytes > MAX_BANK_BYTES) throw Error("\u9898\u5E93\u8D85\u8FC7 5 MB\uFF0C\u6682\u4E0D\u652F\u6301\u6295\u7A3F");
  if (payloadBytes <= MAX_BANK_SINGLE_ROW_BYTES) return { payload: fullPayload, chunks: [] };
  const groups = [];
  let current = [], currentBytes = 2;
  for (const question of submission.questions) {
    const serialized = JSON.stringify(question), size = encoder.encode(serialized).length;
    if (size + 2 > MAX_BANK_CHUNK_BYTES) throw Error("\u5355\u9053\u9898\u76EE\u8D85\u8FC7 300 KB \u5206\u7247\u9650\u5236");
    if (current.length && currentBytes + 1 + size > MAX_BANK_CHUNK_BYTES) {
      groups.push(current);
      current = [];
      currentBytes = 2;
    }
    currentBytes += (current.length ? 1 : 0) + size;
    current.push(question);
  }
  if (current.length) groups.push(current);
  if (!groups.length || groups.length > 32) throw Error("\u9898\u5E93\u5206\u7247\u6570\u91CF\u8D85\u8FC7\u5B89\u5168\u4E0A\u9650");
  const questionsSha256 = await sha256(JSON.stringify(submission.questions));
  const chunks = await Promise.all(groups.map(async (questions, index) => {
    const payload = JSON.stringify(questions), bytes = encoder.encode(payload).length;
    return { index, questionCount: questions.length, payload, payloadBytes: bytes, sha256: await sha256(payload) };
  }));
  const metadata = { ...submission, questions: [], _storage: { mode: "chunks", chunkCount: chunks.length, payloadBytes, questionsSha256 } };
  return { payload: JSON.stringify(metadata), chunks };
}
__name(buildSubmissionStorage, "buildSubmissionStorage");
async function restoreSubmission(db, row) {
  const stored = JSON.parse(row.payload), storage = stored?._storage;
  if (storage?.mode !== "chunks") return stored;
  if (!Number.isSafeInteger(storage.chunkCount) || storage.chunkCount < 1 || storage.chunkCount > 32 || !Number.isSafeInteger(storage.payloadBytes) || storage.payloadBytes < 1 || storage.payloadBytes > MAX_BANK_BYTES || !/^[a-f0-9]{64}$/.test(storage.questionsSha256 || "")) throw Error("\u6295\u7A3F\u5206\u7247\u5143\u6570\u636E\u4E0D\u5408\u6CD5");
  const result = await db.prepare("SELECT chunk_index,question_count,payload,payload_bytes,sha256 FROM BankContributionChunks WHERE contribution_id=? ORDER BY chunk_index ASC").bind(row.id).all();
  const records = result.results || [];
  if (records.length !== storage.chunkCount) throw Error("\u6295\u7A3F\u5206\u7247\u6570\u91CF\u4E0D\u5B8C\u6574");
  const questions = [];
  for (let index = 0; index < records.length; index++) {
    const chunk = records[index], bytes = encoder.encode(chunk.payload).length;
    if (Number(chunk.chunk_index) !== index || bytes !== Number(chunk.payload_bytes) || bytes > MAX_BANK_CHUNK_BYTES || !/^[a-f0-9]{64}$/.test(chunk.sha256 || "") || await sha256(chunk.payload) !== chunk.sha256) throw Error("\u6295\u7A3F\u5206\u7247\u6821\u9A8C\u5931\u8D25");
    const parsed = JSON.parse(chunk.payload);
    if (!Array.isArray(parsed) || !parsed.length || parsed.length !== Number(chunk.question_count)) throw Error("\u6295\u7A3F\u5206\u7247\u9898\u76EE\u6570\u91CF\u4E0D\u5339\u914D");
    questions.push(...parsed);
    if (questions.length > MAX_BANK_QUESTIONS) throw Error("\u6295\u7A3F\u9898\u91CF\u8D85\u8FC7\u5B89\u5168\u4E0A\u9650");
  }
  if (questions.length !== Number(row.question_count) || await sha256(JSON.stringify(questions)) !== storage.questionsSha256) throw Error("\u6295\u7A3F\u6574\u4F53\u6821\u9A8C\u5931\u8D25");
  const { _storage, ...metadata } = stored, submission = { ...metadata, questions };
  if (encoder.encode(JSON.stringify(submission)).length !== storage.payloadBytes) throw Error("\u6295\u7A3F\u8FD8\u539F\u540E\u7684\u5B57\u8282\u6570\u4E0D\u5339\u914D");
  return validateSubmission(submission).submission;
}
__name(restoreSubmission, "restoreSubmission");
async function authorized(c) {
  const secret = c.env.QBANK_CORRECTION_SECRET, header2 = c.req.header("Authorization") || "";
  if (typeof secret !== "string" || secret.length < 32 || !header2.startsWith("Bearer ") || header2.length > 4096) return false;
  const digest = /* @__PURE__ */ __name(async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x))), "digest");
  const [a, b] = await Promise.all([digest(secret), digest(header2.slice(7))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(authorized, "authorized");
var ownerFields = "id,name,contributor,question_count,status,pr_number,created_at,json_extract(payload,'$.targetSubject') AS target_subject,json_extract(payload,'$.reviewNote') AS review_note";
function registerBankContributionRoutes(app2, { dispatch = dispatchBankContribution } = {}) {
  const submit = /* @__PURE__ */ __name(async (c, append) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send2(c, { error: "\u8BF7\u767B\u5F55" }, 401);
    let s, storage;
    try {
      s = validateSubmission(await body(c)).submission;
      if (Boolean(s.targetSubject) !== append) throw Error("\u6295\u7A3F\u65B9\u5F0F\u4E0E\u8BF7\u6C42\u8DEF\u5F84\u4E0D\u5339\u914D");
      if (s.targetSubject && !LEGACY_TARGETS.includes(s.targetSubject) && !await registeredCommunitySubject(s.targetSubject)) throw Error("\u76EE\u6807\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u6682\u4E0D\u53EF\u7528");
      storage = await buildSubmissionStorage(s);
    } catch (e) {
      return send2(c, { error: e.message || "\u9898\u5E93\u683C\u5F0F\u4E0D\u5408\u6CD5" }, 400);
    }
    try {
      const id = crypto.randomUUID().replaceAll("-", ""), db = c.env.DB;
      const statements = [db.prepare("INSERT INTO BankContributions(id,user_id,name,contributor,question_count,payload) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM BankContributions WHERE user_id=? AND created_at>datetime('now','-1 day'))<3 AND NOT EXISTS(SELECT 1 FROM BankContributions WHERE user_id=? AND name=? AND status IN ('pending','processing','review'))").bind(id, uid, s.name, s.contributor || "\u533F\u540D\u7528\u6237", s.questions.length, storage.payload, uid, uid, s.name)];
      for (const chunk of storage.chunks) {
        statements.push(db.prepare("INSERT INTO BankContributionChunks(contribution_id,chunk_index,question_count,payload,payload_bytes,sha256) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM BankContributions WHERE id=?)").bind(id, chunk.index, chunk.questionCount, chunk.payload, chunk.payloadBytes, chunk.sha256, id));
      }
      const results = await db.batch(statements);
      if (Number(results?.[0]?.meta?.changes) !== 1) return send2(c, { error: "\u540C\u4E00\u8BFE\u7A0B\u5DF2\u6709\u5F85\u5BA1\u6838\u6295\u7A3F\uFF0C\u6216\u4ECA\u65E5\u6295\u7A3F\u6B21\u6570\u5DF2\u8FBE 3 \u6B21" }, 409);
      let reviewTrigger = "manual";
      try {
        reviewTrigger = await dispatch(c.env);
      } catch {
      }
      return send2(c, { success: true, id, reviewTrigger, ...s.targetSubject ? { targetSubject: s.targetSubject } : {} }, 201);
    } catch {
      return send2(c, { error: "\u6295\u7A3F\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  }, "submit");
  app2.post("/api/bank-contributions", (c) => submit(c, false));
  app2.post("/api/bank-contributions/append", (c) => submit(c, true));
  app2.get("/api/bank-contributions", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send2(c, { error: "\u8BF7\u767B\u5F55" }, 401);
    try {
      const r = await c.env.DB.prepare("SELECT " + ownerFields + " FROM BankContributions WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(uid).all();
      return send2(c, { items: r.results || [] });
    } catch {
      return send2(c, { error: "\u6295\u7A3F\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/bank-contributions/cancel", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send2(c, { error: "\u8BF7\u767B\u5F55" }, 401);
    try {
      const b = await body(c, 1e3);
      if (!idPattern.test(b?.id || "")) return send2(c, { error: "\u65E0\u6548\u7F16\u53F7" }, 400);
      const [r] = await c.env.DB.batch([
        c.env.DB.prepare("UPDATE BankContributions SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id, uid),
        c.env.DB.prepare("DELETE FROM BankContributionChunks WHERE contribution_id=? AND EXISTS(SELECT 1 FROM BankContributions WHERE id=? AND user_id=? AND status='cancelled')").bind(b.id, b.id, uid)
      ]);
      return r.meta.changes === 1 ? send2(c, { success: true }) : send2(c, { error: "\u5DF2\u8FDB\u5165\u5904\u7406\u6216\u8BB0\u5F55\u4E0D\u5B58\u5728" }, 409);
    } catch {
      return send2(c, { error: "\u64A4\u56DE\u672A\u786E\u8BA4" }, 503);
    }
  });
  app2.get("/api/bank-contribution-jobs", async (c) => {
    if (!await authorized(c)) return send2(c, { error: "Unauthorized" }, 401);
    try {
      const active = await c.env.DB.prepare("SELECT id,status,pr_number FROM BankContributions WHERE status IN ('processing','review') ORDER BY created_at LIMIT 100").all();
      const pending2 = await c.env.DB.prepare("SELECT id,status FROM BankContributions WHERE status='pending' ORDER BY created_at LIMIT 1").all();
      return send2(c, { items: [...active.results || [], ...pending2.results || []] });
    } catch {
      return send2(c, { error: "Queue unavailable" }, 503);
    }
  });
  app2.post("/api/bank-contribution-jobs", async (c) => {
    if (!await authorized(c)) return send2(c, { error: "Unauthorized" }, 401);
    try {
      const b = await body(c, 2e3);
      if (!idPattern.test(b?.id || "")) return send2(c, { error: "Invalid ID" }, 400);
      const db = c.env.DB;
      if (b.action === "check") {
        const row = await db.prepare("SELECT id FROM BankContributions WHERE id=? AND status='processing'").bind(b.id).first();
        return row ? send2(c, { success: true }) : send2(c, { error: "Contribution no longer active" }, 409);
      }
      if (b.action === "claim") {
        await db.prepare("UPDATE BankContributions SET status='processing',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM BankContributions WHERE status IN ('processing','review'))").bind(b.id).run();
        const row = await db.prepare("SELECT id,payload,question_count FROM BankContributions WHERE id=? AND status='processing'").bind(b.id).first();
        if (!row) return send2(c, { error: "Not claimable" }, 409);
        try {
          return send2(c, { success: true, submission: await restoreSubmission(db, row) });
        } catch (error) {
          console.error("[bank contribution restore]", error.message);
          return send2(c, { error: "\u6295\u7A3F\u5206\u7247\u5B8C\u6574\u6027\u6821\u9A8C\u5931\u8D25\uFF0C\u8BF7\u8054\u7CFB\u7EF4\u62A4\u8005" }, 500);
        }
      }
      if (b.action === "reject") {
        if (typeof b.note !== "string" || b.note.length > 300) return send2(c, { error: "Invalid review note" }, 400);
        const r2 = await db.prepare("UPDATE BankContributions SET status='closed',payload=json_set(payload,'$.reviewNote',?),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='processing'").bind(b.note, b.id).run();
        return r2.meta.changes === 1 ? send2(c, { success: true }) : send2(c, { error: "No active contribution" }, 409);
      }
      if (!["review", "merged", "closed"].includes(b.action) || !Number.isSafeInteger(b.pr) || b.pr <= 0) return send2(c, { error: "Invalid transition" }, 400);
      const r = await db.prepare("UPDATE BankContributions SET status=?,pr_number=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review') AND (pr_number IS NULL OR pr_number=?)").bind(b.action, b.pr, b.id, b.pr).run();
      return r.meta.changes === 1 ? send2(c, { success: true }) : send2(c, { error: "No active contribution" }, 409);
    } catch {
      return send2(c, { error: "Queue unavailable" }, 503);
    }
  });
}
__name(registerBankContributionRoutes, "registerBankContributionRoutes");

// src/private-banks.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// ../hfut-quiz_cf/src/utils/correctionContract.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var CORRECTION_PREFIX = "<qbank-correction-v2>";
var CORRECTION_TYPES = { answer: "\u7B54\u6848\u52D8\u8BEF", explanation: "\u89E3\u6790\u52D8\u8BEF", both: "\u7B54\u6848\u53CA\u89E3\u6790\u52D8\u8BEF", question: "\u9898\u5E72\u53CA\u9009\u9879\u52D8\u8BEF" };
var isObjective = /* @__PURE__ */ __name((type) => ["single", "multiple", "judgment"].includes(type), "isObjective");
var same = /* @__PURE__ */ __name((a, b) => JSON.stringify(a) === JSON.stringify(b), "same");
var object = /* @__PURE__ */ __name((x) => x && typeof x === "object" && !Array.isArray(x), "object");
var validText = /* @__PURE__ */ __name((x, max) => typeof x === "string" && x.length <= max && !!x.trim(), "validText");
var publicCorrectionText = /* @__PURE__ */ __name((s) => !/[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s) && !/(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i.test(s), "publicCorrectionText");
var changedText = /* @__PURE__ */ __name((x, max) => validText(x, max) && publicCorrectionText(x), "changedText");
var sort = /* @__PURE__ */ __name((a) => [...a].sort((a2, b) => a2 - b), "sort");
function validIndices(a, type, n) {
  return Array.isArray(a) && a.length > 0 && a.length <= n && a.every((i) => Number.isInteger(i) && i >= 0 && i < n) && new Set(a).size === a.length && (type === "multiple" || a.length === 1);
}
__name(validIndices, "validIndices");
function validateTypedCorrection(input, stem, original) {
  if (!object(input) || typeof input.kind !== "string" || !Object.hasOwn(CORRECTION_TYPES, input.kind) || !object(input.baseline) || !object(input.changes)) return null;
  const { kind, baseline: b, changes: c } = input;
  if (!["single", "multiple", "judgment", "fill", "big"].includes(b.type) || !Array.isArray(b.options) || !b.options.length || b.options.length > 32 || b.options.some((x) => typeof x !== "string" || x.length > 12e3) || !validIndices(b.answer, b.type, b.options.length)) return null;
  if (!isObjective(b.type) && (b.options.length !== 1 || b.answer[0] !== 0)) return null;
  const baseline = { type: b.type, options: b.options, answer: sort(b.answer) }, changes = {};
  const allowed = kind === "answer" ? ["answer"] : kind === "explanation" ? ["explanation"] : kind === "both" ? ["answer", "explanation"] : ["stem", "options"];
  if (Object.keys(c).some((k) => !allowed.includes(k))) return null;
  if (kind === "answer" || kind === "both") {
    if (isObjective(b.type)) {
      if (!validIndices(c.answer, b.type, b.options.length) || same(sort(c.answer), baseline.answer)) return null;
      changes.answer = sort(c.answer);
    } else {
      if (!changedText(c.answer, 12e3) || c.answer.trim() === b.options[0].trim()) return null;
      changes.answer = c.answer.trim();
    }
  }
  if (kind === "explanation" || kind === "both") {
    if (!changedText(c.explanation, 5e3) || c.explanation.trim() === original) return null;
    changes.explanation = c.explanation.trim();
  }
  if (kind === "question") {
    if (Object.hasOwn(c, "stem")) {
      if (!changedText(c.stem, 8e3) || c.stem.trim() === stem) return null;
      changes.stem = c.stem.trim();
    }
    if (Object.hasOwn(c, "options")) {
      if (!["single", "multiple"].includes(b.type) || !Array.isArray(c.options) || c.options.length !== b.options.length || same(c.options, b.options)) return null;
      if (c.options.some((x, i) => x !== b.options[i] && !changedText(x, 4e3))) return null;
      const options = c.options.map((x, i) => x === b.options[i] ? x : x.trim());
      if (same(options, b.options) || new Set(options.map((x) => x.normalize("NFKC").replace(/\s+/g, "").toLowerCase())).size !== options.length) return null;
      if (options.some((x, i) => x !== b.options[i] && b.options.includes(x))) return null;
      changes.options = options;
    }
    if (!Object.keys(changes).length) return null;
  }
  return { kind, baseline, changes };
}
__name(validateTypedCorrection, "validateTypedCorrection");
var encodeCorrection = /* @__PURE__ */ __name((x) => CORRECTION_PREFIX + JSON.stringify(x), "encodeCorrection");
function decodeCorrection(s) {
  if (typeof s !== "string" || !s.startsWith(CORRECTION_PREFIX)) return null;
  return JSON.parse(s.slice(CORRECTION_PREFIX.length));
}
__name(decodeCorrection, "decodeCorrection");
function correctionKind(s) {
  try {
    return decodeCorrection(s)?.kind || "explanation";
  } catch {
    return "explanation";
  }
}
__name(correctionKind, "correctionKind");

// src/private-banks.js
var BANK_ID = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
var CORRECTION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var INVITE_CODE = /^QB-[A-F0-9]{32}$/;
var SESSION_ID = /^[A-Za-z0-9_-]{32}$/;
var MAX_PAYLOAD_BYTES = 175e4;
var encoder2 = new TextEncoder();
var OFFLINE_LEASE_MS = 54 * 60 * 60 * 1e3;
var OFFLINE_SIGNING_KV_KEY = "qbank:private-bank:offline-signing-key:v1";
var OFFLINE_SIGNING_INFO = encoder2.encode("qbank-private-bank:offline-signing-key-wrap:v1");
var SERVER_ECDH_PUBLIC_KEY = Object.freeze({
  kty: "EC",
  crv: "P-256",
  x: "nKEmHB9MvlACopHdVx-dbjZnprXmYZpBpJYF6-lRiIU",
  y: "eb7a4326BmL_m29v22lHFHpDNOQNYGgW6jB6Doq9H4s",
  ext: true
});
var offlineSigningKeyCache = /* @__PURE__ */ new WeakMap();
var send3 = /* @__PURE__ */ __name((c, body2, status = 200) => {
  c.header("Cache-Control", "no-store");
  c.header("Pragma", "no-cache");
  c.header("Vary", "Authorization");
  return c.json(body2, status);
}, "send");
var sendPublic = /* @__PURE__ */ __name((c, body2, status = 200) => {
  c.header("Cache-Control", "public, max-age=60");
  c.header("Vary", "Origin");
  return c.json(body2, status);
}, "sendPublic");
var asBytes = /* @__PURE__ */ __name((value) => {
  if (Array.isArray(value)) {
    if (!value.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255)) throw new Error("\u9898\u5E93\u4E8C\u8FDB\u5236\u6570\u636E\u683C\u5F0F\u4E0D\u6B63\u786E");
    return Uint8Array.from(value);
  }
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  const tag = value && typeof value === "object" ? Object.prototype.toString.call(value) : "";
  if (tag === "[object ArrayBuffer]" || tag === "[object SharedArrayBuffer]") return new Uint8Array(value);
  if (typeof value === "string") return new TextEncoder().encode(value);
  return new Uint8Array();
}, "asBytes");
var toBase64 = /* @__PURE__ */ __name((bytes) => {
  const input = asBytes(bytes);
  let binary = "";
  for (let i = 0; i < input.length; i += 32768) binary += String.fromCharCode(...input.subarray(i, i + 32768));
  return btoa(binary);
}, "toBase64");
var fromBase64 = /* @__PURE__ */ __name((value) => {
  if (typeof value !== "string" || value.length > 3e6 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new Error("\u52A0\u5BC6\u6570\u636E\u683C\u5F0F\u4E0D\u6B63\u786E");
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}, "fromBase64");
var fromBase64Url = /* @__PURE__ */ __name((value) => {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{80,100}$/.test(value)) throw new Error("\u4E34\u65F6\u516C\u94A5\u683C\u5F0F\u4E0D\u6B63\u786E");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = fromBase64(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  if (bytes.length !== 65 || bytes[0] !== 4) throw new Error("\u4E34\u65F6\u516C\u94A5\u683C\u5F0F\u4E0D\u6B63\u786E");
  return bytes;
}, "fromBase64Url");
var toBase64Url = /* @__PURE__ */ __name((bytes) => toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "toBase64Url");
var uploadInfo = /* @__PURE__ */ __name((bankId, version3) => encoder2.encode("qbank-private-bank:upload:v1:" + bankId + ":" + version3), "uploadInfo");
var uploadKeyAad = /* @__PURE__ */ __name((bankId, version3) => encoder2.encode("qbank-private-bank:upload-key:v1:" + bankId + ":" + version3), "uploadKeyAad");
var downloadInfo = /* @__PURE__ */ __name((bankId, version3, sessionId, expiresAt) => encoder2.encode("qbank-private-bank:download:v1:" + bankId + ":" + version3 + ":" + sessionId + ":" + expiresAt), "downloadInfo");
var downloadKeyAad = /* @__PURE__ */ __name((bankId, version3, sessionId, expiresAt) => encoder2.encode("qbank-private-bank:download-key:v1:" + bankId + ":" + version3 + ":" + sessionId + ":" + expiresAt), "downloadKeyAad");
function privateBankSubjectId(bankId) {
  return typeof bankId === "string" && BANK_ID.test(bankId) ? "private-" + bankId : null;
}
__name(privateBankSubjectId, "privateBankSubjectId");
function privateBankIdFromSubject(subject) {
  if (typeof subject !== "string" || !subject.startsWith("private-")) return null;
  const id = subject.slice(8);
  return BANK_ID.test(id) ? id : null;
}
__name(privateBankIdFromSubject, "privateBankIdFromSubject");
function privateBankQuestionBelongs(subject, questionId) {
  const bankId = privateBankIdFromSubject(subject);
  if (!bankId || typeof questionId !== "string") return false;
  const prefix = "PRV-" + bankId + "-Q";
  return questionId.startsWith(prefix) && /^[1-9][0-9]*$/.test(questionId.slice(prefix.length));
}
__name(privateBankQuestionBelongs, "privateBankQuestionBelongs");
async function hashPrivateInviteCode(code) {
  const bytes = encoder2.encode(String(code || ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashPrivateInviteCode, "hashPrivateInviteCode");
async function hashText(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder2.encode(String(value)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashText, "hashText");
function normalizeCode(value) {
  if (typeof value !== "string" || value.length > 80) return "";
  return value.trim().replace(/\s+/g, "").toUpperCase();
}
__name(normalizeCode, "normalizeCode");
function bankMeta(row, uid) {
  const owner = Number(row.owner_id) === Number(uid);
  return {
    id: privateBankSubjectId(row.bank_id),
    bankId: row.bank_id,
    privateBank: true,
    owner,
    role: owner ? "owner" : "unlocked",
    name: row.name,
    shortName: row.short_name || row.name,
    category: row.category || "\u5176\u4ED6",
    description: row.description || "\u79C1\u6709\u9898\u5E93 \xB7 \u9080\u8BF7\u7801\u89E3\u9501",
    icon: row.icon || "\u{1F512}",
    questionCount: Number(row.question_count) || 0,
    hasAiExplanation: Number(row.has_ai_explanation) === 1,
    version: Number(row.version) || 1,
    updatedAt: row.updated_at || null,
    grantCount: owner ? Number(row.grant_count) || 0 : void 0,
    openCorrectionCount: owner ? Number(row.open_correction_count) || 0 : void 0
  };
}
__name(bankMeta, "bankMeta");
function validateMetadata(body2) {
  const raw2 = body2?.metadata;
  if (!raw2 || typeof raw2 !== "object") throw new Error("\u9898\u5E93\u4FE1\u606F\u4E0D\u5B8C\u6574");
  const name = String(raw2.name || "").trim();
  const category = String(raw2.category || "\u5176\u4ED6").trim();
  const shortName = String(raw2.shortName || name).trim();
  const description = String(raw2.description || "").trim();
  const icon = String(raw2.icon || "\u{1F512}").trim();
  const questionCount = Number(raw2.questionCount);
  const hasAiExplanation = raw2.hasAiExplanation === true;
  if (!name || name.length > 100 || !category || category.length > 60 || !shortName || shortName.length > 60 || description.length > 300 || icon.length > 16) throw new Error("\u9898\u5E93\u540D\u79F0\u3001\u5206\u7C7B\u3001\u7B80\u4ECB\u6216\u56FE\u6807\u4E0D\u7B26\u5408\u8981\u6C42");
  if (!Number.isSafeInteger(questionCount) || questionCount < 1 || questionCount > 1e4) throw new Error("\u9898\u76EE\u6570\u91CF\u4E0D\u5408\u6CD5");
  return { name, category, shortName, description, icon, questionCount, hasAiExplanation };
}
__name(validateMetadata, "validateMetadata");
function decodeCryptoUpload(body2) {
  const raw2 = body2?.crypto;
  if (!raw2 || raw2.encryptionVersion !== 1) throw new Error("\u4E0D\u652F\u6301\u7684\u9898\u5E93\u52A0\u5BC6\u7248\u672C");
  const publicKey = fromBase64Url(raw2.clientPublicKey);
  const salt = fromBase64(raw2.salt), wrapIv = fromBase64(raw2.wrapIv), wrappedKey = fromBase64(raw2.wrappedKey);
  const payloadIv = fromBase64(raw2.payloadIv), ciphertext = fromBase64(raw2.ciphertext);
  const payloadBytes = Number(raw2.payloadBytes);
  if (salt.length !== 16 || wrapIv.length !== 12 || wrappedKey.length !== 48 || payloadIv.length !== 12) throw new Error("\u52A0\u5BC6\u53C2\u6570\u957F\u5EA6\u4E0D\u6B63\u786E");
  if (!Number.isSafeInteger(payloadBytes) || payloadBytes < 2 || payloadBytes > MAX_PAYLOAD_BYTES || ciphertext.length !== payloadBytes + 16) throw new Error("\u52A0\u5BC6\u9898\u5E93\u5927\u5C0F\u4E0D\u6B63\u786E");
  return { publicKey, salt, wrapIv, wrappedKey, payloadIv, ciphertext, payloadBytes };
}
__name(decodeCryptoUpload, "decodeCryptoUpload");
async function getServerPrivateKey(env2) {
  const binding2 = env2.QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY;
  if (binding2?.type === "private" && binding2.algorithm?.name === "ECDH" && binding2.algorithm?.namedCurve === "P-256" && binding2.usages?.includes("deriveBits")) return binding2;
  if (typeof binding2 !== "string" || binding2.length > 2048) throw new Error("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E");
  const pkcs8 = fromBase64(binding2);
  try {
    return await crypto.subtle.importKey(
      "pkcs8",
      pkcs8,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveBits"]
    );
  } finally {
    pkcs8.fill(0);
  }
}
__name(getServerPrivateKey, "getServerPrivateKey");
async function deriveWrappingKeyFromPublicKey(privateKey, remotePublic, salt, info) {
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: remotePublic }, privateKey, 256);
  const material = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  new Uint8Array(shared).fill(0);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
__name(deriveWrappingKeyFromPublicKey, "deriveWrappingKeyFromPublicKey");
async function deriveWrappingKey(privateKey, remotePublicBytes, salt, info) {
  const remotePublic = await crypto.subtle.importKey("raw", remotePublicBytes, { name: "ECDH", namedCurve: "P-256" }, false, []);
  return deriveWrappingKeyFromPublicKey(privateKey, remotePublic, salt, info);
}
__name(deriveWrappingKey, "deriveWrappingKey");
async function getOfflineSigningKey(env2, serverPrivateKey) {
  const kv = env2.RESOURCE_GUARD;
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") throw new Error("\u79C1\u6709\u9898\u5E93\u79BB\u7EBF\u6388\u6743\u5B58\u50A8\u672A\u914D\u7F6E");
  let cached = offlineSigningKeyCache.get(kv);
  if (!cached) {
    cached = (async () => {
      const serverPublic = await crypto.subtle.importKey("jwk", SERVER_ECDH_PUBLIC_KEY, { name: "ECDH", namedCurve: "P-256" }, false, []);
      let stored = await kv.get(OFFLINE_SIGNING_KV_KEY, "json");
      if (typeof stored === "string") {
        try {
          stored = JSON.parse(stored);
        } catch {
          stored = null;
        }
      }
      if (stored?.v === 1 && stored.salt && stored.iv && stored.ciphertext && stored.publicKey) {
        try {
          const salt = fromBase64(stored.salt), iv = fromBase64(stored.iv), ciphertext = fromBase64(stored.ciphertext);
          if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 64) throw new Error("\u79BB\u7EBF\u7B7E\u540D\u5BC6\u94A5\u5BC6\u6587\u957F\u5EA6\u65E0\u6548");
          const wrappingKey = await deriveWrappingKeyFromPublicKey(serverPrivateKey, serverPublic, salt, OFFLINE_SIGNING_INFO);
          const pkcs82 = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: OFFLINE_SIGNING_INFO }, wrappingKey, ciphertext);
          try {
            const privateKey = await crypto.subtle.importKey("pkcs8", pkcs82, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
            const publicKey = stored.publicKey;
            if (publicKey?.kty !== "EC" || publicKey?.crv !== "P-256" || typeof publicKey.x !== "string" || typeof publicKey.y !== "string" || publicKey.d) throw new Error("\u79BB\u7EBF\u7B7E\u540D\u516C\u94A5\u65E0\u6548");
            return { privateKey, publicKey };
          } finally {
            new Uint8Array(pkcs82).fill(0);
          }
        } catch (error) {
          console.warn("[private bank offline signing key] stored key unavailable; rotate", error?.name || "Error");
        }
      }
      const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
      try {
        const publicKey = await crypto.subtle.exportKey("jwk", pair.publicKey);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const wrappingKey = await deriveWrappingKeyFromPublicKey(serverPrivateKey, serverPublic, salt, OFFLINE_SIGNING_INFO);
        const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: OFFLINE_SIGNING_INFO }, wrappingKey, pkcs8);
        await kv.put(OFFLINE_SIGNING_KV_KEY, JSON.stringify({
          v: 1,
          salt: toBase64(salt),
          iv: toBase64(iv),
          ciphertext: toBase64(new Uint8Array(ciphertext)),
          publicKey
        }));
        const privateKey = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
        return { privateKey, publicKey };
      } finally {
        pkcs8.fill(0);
      }
    })();
    offlineSigningKeyCache.set(kv, cached);
    cached.catch(() => offlineSigningKeyCache.delete(kv));
  }
  return cached;
}
__name(getOfflineSigningKey, "getOfflineSigningKey");
async function issueOfflineLease(env2, serverPrivateKey, { bankId, userId: userId2, version: version3, deviceId }) {
  const signer = await getOfflineSigningKey(env2, serverPrivateKey);
  const issuedAt = Date.now();
  const payload = { iss: "qbank-private-bank", v: 1, bankId, userId: Number(userId2), version: Number(version3), deviceId, issuedAt, expiresAt: issuedAt + OFFLINE_LEASE_MS };
  const encoded = toBase64Url(encoder2.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signer.privateKey, encoder2.encode(encoded));
  return { token: encoded + "." + toBase64Url(new Uint8Array(signature)), publicKey: signer.publicKey };
}
__name(issueOfflineLease, "issueOfflineLease");
async function deviceIdForPublicKey(publicKeyBytes) {
  const digest = await crypto.subtle.digest("SHA-256", publicKeyBytes);
  return toBase64Url(new Uint8Array(digest));
}
__name(deviceIdForPublicKey, "deviceIdForPublicKey");
async function getActiveGrant(db, uid, bankId) {
  return db.prepare("SELECT 1 AS ok FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL").bind(uid, bankId).first();
}
__name(getActiveGrant, "getActiveGrant");
async function getAccessibleBank(db, uid, bankId) {
  return db.prepare(
    "SELECT b.* FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))"
  ).bind(bankId, uid, uid).first();
}
__name(getAccessibleBank, "getAccessibleBank");
async function getAccessibleBankVersion(db, uid, bankId) {
  return db.prepare(
    "SELECT b.bank_id,b.version FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))"
  ).bind(bankId, uid, uid).first();
}
__name(getAccessibleBankVersion, "getAccessibleBankVersion");
async function hasAccessibleBank(db, uid, bankId) {
  return db.prepare(
    "SELECT 1 AS ok FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))"
  ).bind(bankId, uid, uid).first();
}
__name(hasAccessibleBank, "hasAccessibleBank");
async function getOwnedBank(db, uid, bankId) {
  return db.prepare("SELECT bank_id,owner_id,version,is_active FROM PrivateBanks WHERE bank_id=? AND owner_id=? AND is_active=1").bind(bankId, uid).first();
}
__name(getOwnedBank, "getOwnedBank");
async function checkRateLimit(c, scope) {
  const limiter = c.env.QBANK_PRIVATE_BANK_WRITE_LIMIT;
  if (!limiter) return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u9650\u6D41\u670D\u52A1\u672A\u914D\u7F6E\uFF0C\u8BF7\u8054\u7CFB\u7EF4\u62A4\u8005" }, 503);
  const uid = c.get("user")?.id;
  const ip = String(c.req.header("CF-Connecting-IP") || "unknown").slice(0, 80);
  try {
    const result = await limiter.limit({ key: "qbank:private-bank:" + scope + ":" + uid + ":" + ip });
    if (result?.success) return null;
    c.header("Retry-After", "60");
    return send3(c, { error: "\u64CD\u4F5C\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5" }, 429);
  } catch {
    c.header("Retry-After", "60");
    return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u9650\u6D41\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}
__name(checkRateLimit, "checkRateLimit");
function inviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "QB-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
__name(inviteCode, "inviteCode");
function normalizeExpiry(value) {
  if (value === null || value === void 0 || value === "") return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new Error("\u6709\u6548\u671F\u5FC5\u987B\u662F\u672A\u6765\u65F6\u95F4");
  return date.toISOString();
}
__name(normalizeExpiry, "normalizeExpiry");
function normalizeMaxUses(value, type) {
  if (type === "dynamic") return 1;
  if (value === null || value === void 0 || value === "") return null;
  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 1 || count > 1e4) throw new Error("\u4F7F\u7528\u4EBA\u6570\u4E0A\u9650\u987B\u4E3A 1 \u81F3 10000");
  return count;
}
__name(normalizeMaxUses, "normalizeMaxUses");
async function saveBank(c, bankId, updating, parsedBody = null) {
  const uid = c.get("user")?.id;
  if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
  const limited = await checkRateLimit(c, "write");
  if (limited) return limited;
  if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u7F16\u53F7\u4E0D\u5408\u6CD5" }, 400);
  let body2 = parsedBody;
  if (!body2) {
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
  }
  let metadata, cryptoData, version3;
  try {
    metadata = validateMetadata(body2);
    cryptoData = decodeCryptoUpload(body2);
    version3 = Number(body2.version);
    if (!Number.isSafeInteger(version3) || version3 < 1) throw new Error("\u9898\u5E93\u7248\u672C\u4E0D\u5408\u6CD5");
  } catch (error) {
    return send3(c, { error: error.message }, 400);
  }
  const db = c.env.DB;
  try {
    const existing = await db.prepare("SELECT bank_id,owner_id,version,is_active FROM PrivateBanks WHERE bank_id=?").bind(bankId).first();
    if (updating) {
      if (!existing || Number(existing.owner_id) !== uid || Number(existing.is_active) !== 1) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      if (version3 !== Number(existing.version) + 1) return send3(c, { error: "\u9898\u5E93\u7248\u672C\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u5217\u8868\u540E\u91CD\u8BD5" }, 409);
    } else {
      if (existing) return send3(c, { error: "\u9898\u5E93\u7F16\u53F7\u5DF2\u5B58\u5728\uFF0C\u8BF7\u91CD\u65B0\u521B\u5EFA" }, 409);
      if (version3 !== 1) return send3(c, { error: "\u65B0\u9898\u5E93\u7248\u672C\u5FC5\u987B\u4ECE 1 \u5F00\u59CB" }, 400);
    }
    const privateKey = await getServerPrivateKey(c.env);
    const wrappingKey = await deriveWrappingKey(privateKey, cryptoData.publicKey, cryptoData.salt, uploadInfo(bankId, version3));
    const rawContentKey = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: cryptoData.wrapIv, additionalData: uploadKeyAad(bankId, version3) },
      wrappingKey,
      cryptoData.wrappedKey
    );
    const validContentKey = rawContentKey.byteLength === 32;
    new Uint8Array(rawContentKey).fill(0);
    if (!validContentKey) return send3(c, { error: "\u9898\u5E93\u5185\u5BB9\u5BC6\u94A5\u65E0\u6548" }, 400);
    const values = [
      metadata.name,
      metadata.shortName,
      metadata.category,
      metadata.description,
      metadata.icon,
      metadata.questionCount,
      Number(metadata.hasAiExplanation),
      version3,
      cryptoData.ciphertext,
      cryptoData.payloadIv,
      cryptoData.wrappedKey,
      cryptoData.publicKey,
      cryptoData.salt,
      cryptoData.wrapIv,
      cryptoData.payloadBytes
    ];
    if (updating) {
      const result = await db.prepare(
        "UPDATE PrivateBanks SET name=?,short_name=?,category=?,description=?,icon=?,question_count=?,has_ai_explanation=?,version=?,payload_ciphertext=?,payload_iv=?,wrapped_content_key=?,upload_public_key=?,upload_salt=?,upload_wrap_iv=?,payload_bytes=?,updated_at=CURRENT_TIMESTAMP WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1"
      ).bind(...values, bankId, uid, version3 - 1).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u9898\u5E93\u5DF2\u88AB\u5176\u4ED6\u64CD\u4F5C\u66F4\u65B0\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5" }, 409);
    } else {
      await db.prepare(
        "INSERT INTO PrivateBanks(bank_id,owner_id,name,short_name,category,description,icon,question_count,has_ai_explanation,version,payload_ciphertext,payload_iv,wrapped_content_key,upload_public_key,upload_salt,upload_wrap_iv,payload_bytes,is_active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)"
      ).bind(bankId, uid, ...values).run();
    }
    const row = await db.prepare(
      "SELECT b.bank_id,b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,(SELECT count(*) FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.revoked_at IS NULL) AS grant_count,(SELECT count(*) FROM PrivateBankCorrections c WHERE c.bank_id=b.bank_id AND c.status='open') AS open_correction_count FROM PrivateBanks b WHERE b.bank_id=?"
    ).bind(bankId).first();
    return send3(c, { success: true, bank: bankMeta(row, uid) }, updating ? 200 : 201);
  } catch (error) {
    console.error("[private bank save]", error);
    if (String(error.message || "").includes("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E")) return send3(c, { error: error.message }, 503);
    if (String(error.name || "").includes("OperationError")) return send3(c, { error: "\u9898\u5E93\u5BC6\u94A5\u5C01\u88C5\u9A8C\u8BC1\u5931\u8D25\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u6587\u4EF6\u5E76\u4E0A\u4F20" }, 400);
    return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
  }
}
__name(saveBank, "saveBank");
var trialInfo = /* @__PURE__ */ __name((bankId) => encoder2.encode("qbank-private-bank:trial:v1:" + bankId), "trialInfo");
var trialAad = /* @__PURE__ */ __name((bankId) => encoder2.encode("qbank-private-bank:trial-payload:v1:" + bankId), "trialAad");
var listingMeta = /* @__PURE__ */ __name((row) => ({ listed: row.listed === 1, trialEnabled: row.trial_enabled === 1, trialCount: Number(row.trial_count) || 0, contact: row.contact || "", creatorLabel: row.creator_label || "" }), "listingMeta");
function sampleTrialQuestions(questions) {
  const randomPool = new Uint32Array(1024);
  let randomIndex = randomPool.length;
  const randomWord = /* @__PURE__ */ __name(() => {
    if (randomIndex === randomPool.length) {
      crypto.getRandomValues(randomPool);
      randomIndex = 0;
    }
    return randomPool[randomIndex++];
  }, "randomWord");
  const shuffle = /* @__PURE__ */ __name((items) => {
    for (let i = items.length - 1; i > 0; i--) {
      const bound = i + 1, limit = 4294967296 - 4294967296 % bound;
      let value;
      do {
        value = randomWord();
      } while (value >= limit);
      const j = value % bound;
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }, "shuffle");
  if (questions.length <= 30) return [...questions];
  const groups = /* @__PURE__ */ new Map();
  for (const [index, q] of questions.entries()) {
    const id = Number(q?.lectureId);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(index);
  }
  const buckets = shuffle([...groups.values()].map(shuffle)), chosen = [];
  while (chosen.length < 30) {
    for (const bucket of buckets) {
      if (bucket.length) chosen.push(bucket.pop());
      if (chosen.length === 30) break;
    }
  }
  return chosen.sort((a, b) => a - b).map((index) => questions[index]);
}
__name(sampleTrialQuestions, "sampleTrialQuestions");
async function buildTrialSnapshot(env2, row) {
  const privateKey = await getServerPrivateKey(env2), bankId = row.bank_id, version3 = Number(row.version);
  const uploadKey = await deriveWrappingKey(privateKey, asBytes(row.upload_public_key), asBytes(row.upload_salt), uploadInfo(bankId, version3));
  const rawKey = await crypto.subtle.decrypt({ name: "AES-GCM", iv: asBytes(row.upload_wrap_iv), additionalData: uploadKeyAad(bankId, version3) }, uploadKey, asBytes(row.wrapped_content_key));
  let bytes, trialBytes;
  try {
    const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
    bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: asBytes(row.payload_iv), additionalData: encoder2.encode("qbank-private-bank:payload:v1:" + bankId + ":" + version3) }, key, asBytes(row.payload_ciphertext)));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (payload.schemaVersion !== 1 || !Array.isArray(payload.questions) || payload.questions.length !== Number(row.question_count) || !Array.isArray(payload.lectures)) throw new Error("Invalid private bank payload");
    const questions = sampleTrialQuestions(payload.questions);
    const ids = /* @__PURE__ */ new Set();
    for (const q of questions) {
      if (!privateBankQuestionBelongs(privateBankSubjectId(bankId), q?.id) || ids.has(q.id)) throw new Error("Invalid trial question ID");
      ids.add(q.id);
    }
    const chapterIds = new Set(questions.map((q) => Number(q.lectureId)));
    const lectures = payload.lectures.filter((ch) => chapterIds.has(Number(ch.id))).map((ch) => ({ id: ch.id, name: ch.name }));
    if (!questions.length || lectures.length !== chapterIds.size) throw new Error("Invalid trial chapters");
    trialBytes = encoder2.encode(JSON.stringify({ schemaVersion: 1, lectures, questions }));
    const publicKey = asBytes(row.upload_public_key), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const trialKey = await deriveWrappingKey(privateKey, publicKey, salt, trialInfo(bankId));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: trialAad(bankId) }, trialKey, trialBytes));
    return { count: questions.length, ciphertext, iv, publicKey, salt };
  } finally {
    new Uint8Array(rawKey).fill(0);
    bytes?.fill(0);
    trialBytes?.fill(0);
  }
}
__name(buildTrialSnapshot, "buildTrialSnapshot");
function registerPrivateBankListingRoutes(app2) {
  app2.get("/api/private-banks/catalog", async (c) => {
    const limited = await checkRateLimit(c, "public-catalog");
    if (limited) return limited;
    try {
      const result = await c.env.DB.prepare("SELECT b.bank_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,l.listed,l.trial_enabled,l.trial_count,l.contact,l.creator_label FROM PrivateBankListings l JOIN PrivateBanks b ON b.bank_id=l.bank_id WHERE l.listed=1 AND b.is_active=1 ORDER BY b.updated_at DESC LIMIT 200").all();
      return sendPublic(c, { success: true, banks: (result.results || []).map((r) => ({ ...bankMeta(r, void 0), owner: false, role: "locked", ...listingMeta(r) })) });
    } catch {
      return send3(c, { error: "\u516C\u5F00\u79C1\u6709\u9898\u5E93\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/listing", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "listing");
    if (limited) return limited;
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u7BA1\u7406\u6743\u9650" }, 404);
      const row = await c.env.DB.prepare("SELECT listed,trial_enabled,trial_count,contact,creator_label FROM PrivateBankListings WHERE bank_id=?").bind(bankId).first();
      return send3(c, { success: true, listing: listingMeta(row || {}) });
    } catch {
      return send3(c, { error: "\u5C55\u793A\u8BBE\u7F6E\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.put("/api/private-banks/:bankId/listing", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "listing-write");
    if (limited) return limited;
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF" }, 400);
    }
    if (typeof body2?.listed !== "boolean" || typeof body2?.trialEnabled !== "boolean" || typeof body2?.description !== "string" || typeof body2?.contact !== "string" || typeof body2?.creatorLabel !== "string" || body2.description.length > 300 || body2.contact.length > 300 || body2.creatorLabel.length > 60 || body2.trialEnabled && !body2.listed) return send3(c, { error: "\u5C55\u793A\u8BBE\u7F6E\u683C\u5F0F\u9519\u8BEF" }, 400);
    try {
      const db = c.env.DB, owned = await getOwnedBank(db, uid, bankId);
      if (!owned) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u7BA1\u7406\u6743\u9650" }, 404);
      const existing = await db.prepare("SELECT trial_count FROM PrivateBankListings WHERE bank_id=?").bind(bankId).first();
      let snapshot = null;
      if (body2.trialEnabled && !Number(existing?.trial_count)) {
        const row2 = await getAccessibleBank(db, uid, bankId);
        if (!row2 || Number(row2.version) !== Number(owned.version)) return send3(c, { error: "\u9898\u5E93\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5" }, 409);
        snapshot = await buildTrialSnapshot(c.env, row2);
      }
      const result = await db.batch([
        db.prepare("INSERT INTO PrivateBankListings(bank_id,listed,trial_enabled,contact,creator_label,trial_count,trial_ciphertext,trial_iv,trial_public_key,trial_salt) SELECT ?,?,?,?, ?,COALESCE((SELECT NULLIF(trial_count,0) FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_ciphertext FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_iv FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_public_key FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_salt FROM PrivateBankListings WHERE bank_id=?),?) WHERE EXISTS(SELECT 1 FROM PrivateBanks WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1) ON CONFLICT(bank_id) DO UPDATE SET listed=excluded.listed,trial_enabled=excluded.trial_enabled,contact=excluded.contact,creator_label=excluded.creator_label,trial_count=CASE WHEN PrivateBankListings.trial_count>0 THEN PrivateBankListings.trial_count ELSE excluded.trial_count END,trial_ciphertext=COALESCE(PrivateBankListings.trial_ciphertext,excluded.trial_ciphertext),trial_iv=COALESCE(PrivateBankListings.trial_iv,excluded.trial_iv),trial_public_key=COALESCE(PrivateBankListings.trial_public_key,excluded.trial_public_key),trial_salt=COALESCE(PrivateBankListings.trial_salt,excluded.trial_salt)").bind(bankId, Number(body2.listed), Number(body2.trialEnabled), body2.contact.trim(), body2.creatorLabel.trim(), bankId, snapshot?.count || 0, bankId, snapshot?.ciphertext || null, bankId, snapshot?.iv || null, bankId, snapshot?.publicKey || null, bankId, snapshot?.salt || null, bankId, uid, owned.version),
        db.prepare("UPDATE PrivateBanks SET description=? WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1").bind(body2.description.trim(), bankId, uid, owned.version)
      ]);
      if (Number(result[0]?.meta?.changes) !== 1 || Number(result[1]?.meta?.changes) !== 1) return send3(c, { error: "\u9898\u5E93\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5" }, 409);
      const row = await db.prepare("SELECT listed,trial_enabled,trial_count,contact,creator_label FROM PrivateBankListings WHERE bank_id=?").bind(bankId).first();
      return send3(c, { success: true, listing: listingMeta(row), description: body2.description.trim() });
    } catch (error) {
      console.error("[private bank listing save]", error?.name);
      return send3(c, { error: "\u5C55\u793A\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/trial", async (c) => {
    const bankId = c.req.param("bankId");
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u8BD5\u7528\u4E0D\u53EF\u7528" }, 404);
    const limited = await checkRateLimit(c, "public-trial");
    if (limited) return limited;
    let bytes;
    try {
      const row = await c.env.DB.prepare("SELECT l.trial_count,l.trial_ciphertext,l.trial_iv,l.trial_public_key,l.trial_salt FROM PrivateBankListings l JOIN PrivateBanks b ON b.bank_id=l.bank_id WHERE l.bank_id=? AND l.listed=1 AND l.trial_enabled=1 AND b.is_active=1").bind(bankId).first();
      if (!row) return send3(c, { error: "\u8BE5\u9898\u5E93\u672A\u5F00\u653E\u8BD5\u7528" }, 404);
      const key = await deriveWrappingKey(await getServerPrivateKey(c.env), asBytes(row.trial_public_key), asBytes(row.trial_salt), trialInfo(bankId));
      bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: asBytes(row.trial_iv), additionalData: trialAad(bankId) }, key, asBytes(row.trial_ciphertext)));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(payload.questions) || payload.questions.length !== Number(row.trial_count) || payload.questions.length > 30) throw new Error("Invalid trial snapshot");
      return send3(c, { success: true, payload });
    } catch (error) {
      console.error("[private bank trial]", error?.name);
      return send3(c, { error: "\u8BD5\u7528\u6682\u4E0D\u53EF\u7528" }, 503);
    } finally {
      bytes?.fill(0);
    }
  });
}
__name(registerPrivateBankListingRoutes, "registerPrivateBankListingRoutes");
var correctionInfo = /* @__PURE__ */ __name((bankId, id) => encoder2.encode("qbank-private-bank:correction:v1:" + bankId + ":" + id), "correctionInfo");
var correctionAad = /* @__PURE__ */ __name((bankId, id, questionId) => encoder2.encode("qbank-private-bank:correction-payload:v1:" + bankId + ":" + id + ":" + questionId), "correctionAad");
var VALID_CORRECTION_STATUSES = /* @__PURE__ */ new Set(["open", "resolved", "dismissed"]);
async function encryptPrivateCorrection(env2, bankId, id, questionId, payloadObj) {
  const privateKey = await getServerPrivateKey(env2);
  const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const publicKey = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = encoder2.encode(JSON.stringify(payloadObj));
  try {
    const key = await deriveWrappingKey(privateKey, publicKey, salt, correctionInfo(bankId, id));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: correctionAad(bankId, id, questionId) }, key, bytes));
    return { ciphertext, iv, publicKey, salt };
  } finally {
    bytes.fill(0);
  }
}
__name(encryptPrivateCorrection, "encryptPrivateCorrection");
async function decryptPrivateCorrection(env2, row) {
  const privateKey = await getServerPrivateKey(env2);
  const key = await deriveWrappingKey(privateKey, asBytes(row.payload_public_key), asBytes(row.payload_salt), correctionInfo(row.bank_id, row.id));
  let bytes;
  try {
    bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: asBytes(row.payload_iv), additionalData: correctionAad(row.bank_id, row.id, row.question_id) }, key, asBytes(row.payload_ciphertext)));
    return JSON.parse(new TextDecoder().decode(bytes));
  } finally {
    bytes?.fill(0);
  }
}
__name(decryptPrivateCorrection, "decryptPrivateCorrection");
function validatePrivateCorrectionBody(bankId, body2) {
  const questionId = typeof body2?.questionId === "string" ? body2.questionId.trim() : "";
  if (!privateBankQuestionBelongs(privateBankSubjectId(bankId), questionId)) return null;
  const stem = typeof body2?.stem === "string" ? body2.stem.trim() : "";
  if (!stem || stem.length > 8e3) return null;
  const originalRaw = body2?.original === void 0 ? "\u6682\u65E0\u89E3\u6790" : body2.original;
  if (typeof originalRaw !== "string") return null;
  const original = originalRaw.trim() || "\u6682\u65E0\u89E3\u6790";
  if (original.length > 5e3) return null;
  const correction = validateTypedCorrection(body2?.correction, stem, original);
  if (!correction) return null;
  const reason = typeof body2?.reason === "string" ? body2.reason.trim() : "";
  if (!reason || reason.length > 1e3 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(reason)) return null;
  return { questionId, stem, original, correction, reason, anonymous: Boolean(body2?.anonymous) };
}
__name(validatePrivateCorrectionBody, "validatePrivateCorrectionBody");
function registerPrivateBankCorrectionRoutes(app2) {
  app2.get("/api/private-banks/corrections/mine", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "correction-read");
    if (limited) return limited;
    try {
      const result = await c.env.DB.prepare(
        "SELECT c.id,c.bank_id,c.question_id,c.kind,c.status,c.bank_version,c.payload_ciphertext,c.payload_iv,c.payload_public_key,c.payload_salt,c.created_at,c.updated_at,b.name AS bank_name,b.owner_id,b.is_active,g.user_id AS granted_user_id FROM PrivateBankCorrections c JOIN PrivateBanks b ON b.bank_id=c.bank_id LEFT JOIN PrivateBankGrants g ON g.bank_id=c.bank_id AND g.user_id=c.user_id AND g.revoked_at IS NULL WHERE c.user_id=? ORDER BY c.created_at DESC LIMIT 50"
      ).bind(uid).all();
      const items = [];
      for (const row of result.results || []) {
        const hasAccess = Number(row.is_active) === 1 && (Number(row.owner_id) === uid || row.granted_user_id != null);
        let stem = "", reason = "", anonymous = false;
        if (hasAccess) {
          try {
            const payload = await decryptPrivateCorrection(c.env, row);
            stem = typeof payload?.stem === "string" ? payload.stem : "";
            reason = typeof payload?.reason === "string" ? payload.reason : "";
            anonymous = Boolean(payload?.anonymous);
          } catch (error) {
            console.error("[private bank correction mine decrypt]", error?.name || "Error");
          }
        }
        items.push({
          id: row.id,
          bankId: row.bank_id,
          bankName: row.bank_name,
          questionId: row.question_id,
          kind: row.kind,
          status: row.status,
          bankVersion: Number(row.bank_version) || 1,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          ...hasAccess ? { stem, reason, anonymous } : {}
        });
      }
      return send3(c, { success: true, items });
    } catch (error) {
      console.error("[private bank correction mine]", error?.name || "Error");
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u52D8\u8BEF\u8BB0\u5F55\u6682\u65F6\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/corrections", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "correction-write");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const validated = validatePrivateCorrectionBody(bankId, body2);
    if (!validated) return send3(c, { error: "\u8BF7\u586B\u5199\u6709\u6548\u7684\u52D8\u8BEF\u5185\u5BB9\u548C\u7406\u7531\uFF1B\u4E0D\u5F97\u5305\u542B\u94FE\u63A5\u6216\u5F02\u5E38\u5B57\u7B26" }, 400);
    try {
      const db = c.env.DB;
      const bank = await getAccessibleBankVersion(db, uid, bankId);
      if (!bank) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
      const id = crypto.randomUUID();
      const version3 = Number(bank.version) || 1;
      const encrypted = await encryptPrivateCorrection(c.env, bankId, id, validated.questionId, {
        stem: validated.stem,
        original: validated.original,
        correction: validated.correction,
        reason: validated.reason,
        anonymous: validated.anonymous
      });
      const result = await db.prepare(
        "INSERT OR IGNORE INTO PrivateBankCorrections(id,bank_id,user_id,question_id,kind,status,bank_version,payload_ciphertext,payload_iv,payload_public_key,payload_salt) SELECT ?,?,?,?,?,'open',?,?,?,?,? WHERE (SELECT COUNT(*) FROM PrivateBankCorrections WHERE user_id=? AND created_at>datetime('now','-1 day'))<20"
      ).bind(id, bankId, uid, validated.questionId, validated.correction.kind, version3, encrypted.ciphertext, encrypted.iv, encrypted.publicKey, encrypted.salt, uid).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u540C\u4E00\u9898\u5DF2\u6709\u5F85\u5904\u7406\u52D8\u8BEF\uFF0C\u6216\u4ECA\u65E5\u79C1\u6709\u9898\u5E93\u52D8\u8BEF\u63D0\u4EA4\u5DF2\u8FBE\u4E0A\u9650\uFF0820\u6761\uFF09" }, 409);
      return send3(c, { success: true, id, status: "open", bankVersion: version3 }, 201);
    } catch (error) {
      console.error("[private bank correction create]", error?.name || "Error");
      if (String(error.message || "").includes("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E")) return send3(c, { error: error.message }, 503);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u52D8\u8BEF\u63D0\u4EA4\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/corrections", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "correction-read");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
    try {
      const db = c.env.DB;
      if (!await getOwnedBank(db, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await db.prepare(
        "SELECT c.id,c.bank_id,c.question_id,c.kind,c.status,c.bank_version,c.payload_ciphertext,c.payload_iv,c.payload_public_key,c.payload_salt,c.created_at,c.updated_at,u.username FROM PrivateBankCorrections c JOIN Users u ON u.id=c.user_id WHERE c.bank_id=? AND c.status<>'cancelled' ORDER BY CASE WHEN c.status='open' THEN 0 ELSE 1 END,c.created_at DESC LIMIT 100"
      ).bind(bankId).all();
      const items = [];
      for (const row of result.results || []) {
        try {
          const payload = await decryptPrivateCorrection(c.env, row);
          const anonymous = Boolean(payload?.anonymous);
          items.push({
            id: row.id,
            bankId: row.bank_id,
            questionId: row.question_id,
            kind: row.kind,
            status: row.status,
            bankVersion: Number(row.bank_version) || 1,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            anonymous,
            submitter: anonymous ? "\u533F\u540D\u7528\u6237" : row.username || "\u5DF2\u6388\u6743\u7528\u6237",
            stem: typeof payload?.stem === "string" ? payload.stem : "",
            original: typeof payload?.original === "string" ? payload.original : "\u6682\u65E0\u89E3\u6790",
            correction: payload?.correction || null,
            reason: typeof payload?.reason === "string" ? payload.reason : "",
            decryptError: false
          });
        } catch (error) {
          console.error("[private bank correction decrypt]", error?.name || "Error");
          items.push({
            id: row.id,
            bankId: row.bank_id,
            questionId: row.question_id,
            kind: row.kind,
            status: row.status,
            bankVersion: Number(row.bank_version) || 1,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            anonymous: false,
            submitter: "\u5DF2\u6388\u6743\u7528\u6237",
            stem: "",
            original: "\u6682\u65E0\u89E3\u6790",
            correction: null,
            reason: "",
            decryptError: true
          });
        }
      }
      return send3(c, { success: true, items });
    } catch (error) {
      console.error("[private bank correction list]", error?.name || "Error");
      if (String(error.message || "").includes("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E")) return send3(c, { error: error.message }, 503);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u52D8\u8BEF\u5217\u8868\u6682\u65F6\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/corrections/:correctionId/status", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId"), correctionId = c.req.param("correctionId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "correction-write");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "") || !CORRECTION_ID.test(correctionId || "")) return send3(c, { error: "\u52D8\u8BEF\u8BB0\u5F55\u4E0D\u5B58\u5728" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const status = body2?.status;
    if (!VALID_CORRECTION_STATUSES.has(status)) return send3(c, { error: "\u65E0\u6548\u7684\u52D8\u8BEF\u72B6\u6001" }, 400);
    try {
      const db = c.env.DB;
      if (!await getOwnedBank(db, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await db.prepare(
        "UPDATE PrivateBankCorrections SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND bank_id=? AND status<>'cancelled'"
      ).bind(status, correctionId, bankId).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u52D8\u8BEF\u8BB0\u5F55\u4E0D\u5B58\u5728\u6216\u5DF2\u64A4\u56DE" }, 404);
      return send3(c, { success: true, id: correctionId, status });
    } catch (error) {
      console.error("[private bank correction status]", error?.name || "Error");
      return send3(c, { error: "\u66F4\u65B0\u52D8\u8BEF\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/corrections/:correctionId/cancel", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId"), correctionId = c.req.param("correctionId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "correction-write");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "") || !CORRECTION_ID.test(correctionId || "")) return send3(c, { error: "\u52D8\u8BEF\u8BB0\u5F55\u4E0D\u5B58\u5728" }, 404);
    try {
      const result = await c.env.DB.prepare(
        "UPDATE PrivateBankCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND bank_id=? AND user_id=? AND status='open'"
      ).bind(correctionId, bankId, uid).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u52D8\u8BEF\u8BB0\u5F55\u4E0D\u5B58\u5728\u6216\u5DF2\u5904\u7406\uFF0C\u65E0\u6CD5\u64A4\u56DE" }, 404);
      return send3(c, { success: true, id: correctionId, status: "cancelled" });
    } catch (error) {
      console.error("[private bank correction cancel]", error?.name || "Error");
      return send3(c, { error: "\u64A4\u56DE\u52D8\u8BEF\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
}
__name(registerPrivateBankCorrectionRoutes, "registerPrivateBankCorrectionRoutes");
function registerPrivateBankRoutes(app2) {
  registerPrivateBankListingRoutes(app2);
  registerPrivateBankCorrectionRoutes(app2);
  app2.get("/api/private-banks", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "list");
    if (limited) return limited;
    try {
      const result = await c.env.DB.prepare(
        "SELECT b.bank_id,b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,(SELECT count(*) FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.revoked_at IS NULL) AS grant_count,(SELECT count(*) FROM PrivateBankCorrections c WHERE c.bank_id=b.bank_id AND c.status='open') AS open_correction_count FROM PrivateBanks b WHERE b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL)) ORDER BY b.updated_at DESC"
      ).bind(uid, uid).all();
      return send3(c, { success: true, banks: (result.results || []).map((row) => bankMeta(row, uid)) });
    } catch (error) {
      console.error("[private bank list]", error);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u5217\u8868\u6682\u65F6\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/private-banks", async (c) => {
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    return saveBank(c, body2?.bankId, false, body2);
  });
  app2.put("/api/private-banks/:bankId", (c) => saveBank(c, c.req.param("bankId"), true));
  app2.post("/api/private-banks/redeem", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "redeem");
    if (limited) return limited;
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const outcome = /* @__PURE__ */ __name((status, reason, body3, type) => {
      console.info("[private bank redeem outcome]", JSON.stringify({ status, reason, ...type ? { type } : {} }));
      return send3(c, body3, status);
    }, "outcome");
    const code = normalizeCode(body2?.code);
    if (!INVITE_CODE.test(code)) return outcome(400, "invalid_format", { error: "\u9080\u8BF7\u7801\u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u8BF7\u5B8C\u6574\u590D\u5236 QB- \u5F00\u5934\u7684\u5151\u6362\u7801", code: "INVITE_FORMAT_INVALID" });
    try {
      const db = c.env.DB, codeHash = await hashPrivateInviteCode(code);
      const invite = await db.prepare(
        "SELECT i.invite_id,i.bank_id,i.revoked_at,i.expires_at,i.max_uses,i.used_count,i.invite_type,b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at FROM PrivateInviteCodes i JOIN PrivateBanks b ON b.bank_id=i.bank_id WHERE i.code_hash=? AND b.is_active=1"
      ).bind(codeHash).first();
      if (!invite) return outcome(404, "not_found", { error: "\u9080\u8BF7\u7801\u4E0D\u5B58\u5728\u6216\u5BF9\u5E94\u9898\u5E93\u5DF2\u5173\u95ED", code: "INVITE_NOT_FOUND" });
      if (body2?.expectedBankId && invite.bank_id !== body2.expectedBankId) return outcome(404, "wrong_bank", { error: "\u9080\u8BF7\u7801\u4E0D\u5C5E\u4E8E\u5F53\u524D\u9898\u5E93", code: "INVITE_WRONG_BANK" }, invite.invite_type);
      if (invite.revoked_at) return outcome(404, "revoked", { error: "\u9080\u8BF7\u7801\u5DF2\u64A4\u9500\uFF0C\u8BF7\u8054\u7CFB\u521B\u5EFA\u8005\u83B7\u53D6\u65B0\u7801", code: "INVITE_REVOKED" }, invite.invite_type);
      if (invite.expires_at && invite.expires_at <= (/* @__PURE__ */ new Date()).toISOString()) return outcome(404, "expired", { error: "\u9080\u8BF7\u7801\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u8054\u7CFB\u521B\u5EFA\u8005\u83B7\u53D6\u65B0\u7801", code: "INVITE_EXPIRED" }, invite.invite_type);
      if (Number(invite.owner_id) === uid || await getActiveGrant(db, uid, invite.bank_id)) {
        return outcome(200, "already_unlocked", { success: true, alreadyUnlocked: true, bank: bankMeta(invite, uid) }, invite.invite_type);
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const results = await db.batch([
        db.prepare(
          "UPDATE PrivateInviteCodes SET used_count=used_count+1 WHERE invite_id=? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>?) AND (max_uses IS NULL OR used_count<max_uses) AND NOT EXISTS(SELECT 1 FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL)"
        ).bind(invite.invite_id, now, uid, invite.bank_id),
        db.prepare(
          "INSERT INTO PrivateBankGrants(user_id,bank_id,invite_id,granted_at,revoked_at) SELECT ?,?,?,?,NULL WHERE changes()=1 ON CONFLICT(user_id,bank_id) DO UPDATE SET invite_id=excluded.invite_id,granted_at=excluded.granted_at,revoked_at=NULL"
        ).bind(uid, invite.bank_id, invite.invite_id, now)
      ]);
      if (Number(results?.[0]?.meta?.changes) !== 1) {
        if (await getActiveGrant(db, uid, invite.bank_id)) return outcome(200, "already_unlocked", { success: true, alreadyUnlocked: true, bank: bankMeta(invite, uid) }, invite.invite_type);
        return outcome(409, "unavailable_or_exhausted", { error: "\u9080\u8BF7\u7801\u5DF2\u5931\u6548\u3001\u8FC7\u671F\u6216\u5151\u6362\u6B21\u6570\u5DF2\u7528\u5B8C", code: "INVITE_UNAVAILABLE" }, invite.invite_type);
      }
      if (!await getActiveGrant(db, uid, invite.bank_id)) return outcome(503, "grant_missing", { error: "\u5151\u6362\u672A\u5B8C\u6210\u6388\u6743\uFF0C\u8BF7\u8054\u7CFB\u7EF4\u62A4\u8005", code: "INVITE_GRANT_MISSING" }, invite.invite_type);
      return outcome(200, "redeemed", { success: true, alreadyUnlocked: false, bank: bankMeta(invite, uid) }, invite.invite_type);
    } catch (error) {
      console.error("[private bank redeem]", error);
      return send3(c, { error: "\u9080\u8BF7\u7801\u5151\u6362\u6682\u65F6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/invites", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "invite");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const type = body2?.type;
    if (!["dynamic", "static"].includes(type)) return send3(c, { error: "\u9080\u8BF7\u7801\u7C7B\u578B\u4E0D\u6B63\u786E" }, 400);
    let expiresAt, maxUses;
    try {
      expiresAt = normalizeExpiry(body2.expiresAt);
      maxUses = normalizeMaxUses(body2.maxUses, type);
    } catch (error) {
      return send3(c, { error: error.message }, 400);
    }
    try {
      const bank = await getOwnedBank(c.env.DB, uid, bankId);
      if (!bank) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const code = inviteCode(), inviteId = crypto.randomUUID(), codeHash = await hashPrivateInviteCode(code);
      const statements = [];
      if (type === "dynamic") statements.push(c.env.DB.prepare(
        "UPDATE PrivateInviteCodes SET revoked_at=CURRENT_TIMESTAMP WHERE bank_id=? AND invite_type='dynamic' AND revoked_at IS NULL"
      ).bind(bankId));
      statements.push(c.env.DB.prepare(
        "INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,invite_type,max_uses,used_count,expires_at,revoked_at) VALUES(?,?,?,?,?,0,?,NULL)"
      ).bind(inviteId, bankId, codeHash, type, maxUses, expiresAt));
      await c.env.DB.batch(statements);
      return send3(c, { success: true, code, invite: { id: inviteId, type, maxUses, usedCount: 0, expiresAt, createdAt: (/* @__PURE__ */ new Date()).toISOString() } }, 201);
    } catch (error) {
      console.error("[private bank invite create]", error);
      return send3(c, { error: "\u9080\u8BF7\u7801\u521B\u5EFA\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/invites", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "manage-invites");
    if (limited) return limited;
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await c.env.DB.prepare(
        "SELECT invite_id AS id,invite_type AS type,max_uses AS maxUses,used_count AS usedCount,expires_at AS expiresAt,revoked_at AS revokedAt,created_at AS createdAt FROM PrivateInviteCodes WHERE bank_id=? ORDER BY created_at DESC"
      ).bind(bankId).all();
      return send3(c, { success: true, invites: result.results || [] });
    } catch (error) {
      return send3(c, { error: "\u9080\u8BF7\u7801\u5217\u8868\u6682\u65F6\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/invites/:inviteId/revoke", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId"), inviteId = c.req.param("inviteId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "invite");
    if (limited) return limited;
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await c.env.DB.prepare(
        "UPDATE PrivateInviteCodes SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE invite_id=? AND bank_id=?"
      ).bind(inviteId, bankId).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u9080\u8BF7\u7801\u4E0D\u5B58\u5728" }, 404);
      return send3(c, { success: true });
    } catch (error) {
      return send3(c, { error: "\u9080\u8BF7\u7801\u64A4\u9500\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/grants", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "manage-grants");
    if (limited) return limited;
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await c.env.DB.prepare(
        "SELECT g.user_id AS userId,u.username AS username,g.granted_at AS grantedAt FROM PrivateBankGrants g JOIN Users u ON u.id=g.user_id WHERE g.bank_id=? AND g.revoked_at IS NULL ORDER BY g.granted_at DESC"
      ).bind(bankId).all();
      return send3(c, { success: true, grants: result.results || [] });
    } catch (error) {
      return send3(c, { error: "\u6388\u6743\u7528\u6237\u5217\u8868\u6682\u65F6\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.delete("/api/private-banks/:bankId/grants/:userId", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId"), target = Number(c.req.param("userId"));
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "manage");
    if (limited) return limited;
    if (!Number.isSafeInteger(target) || target <= 0) return send3(c, { error: "\u7528\u6237\u7F16\u53F7\u4E0D\u6B63\u786E" }, 400);
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await c.env.DB.prepare(
        "UPDATE PrivateBankGrants SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE bank_id=? AND user_id=? AND revoked_at IS NULL"
      ).bind(bankId, target).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u8BE5\u7528\u6237\u6CA1\u6709\u6709\u6548\u6388\u6743" }, 404);
      return send3(c, { success: true });
    } catch (error) {
      return send3(c, { error: "\u64A4\u9500\u7528\u6237\u6388\u6743\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.delete("/api/private-banks/:bankId", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "manage");
    if (limited) return limited;
    try {
      if (!await getOwnedBank(c.env.DB, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      const result = await c.env.DB.prepare("DELETE FROM PrivateBanks WHERE bank_id=? AND owner_id=?").bind(bankId, uid).run();
      if (Number(result.meta?.changes) !== 1) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u4F60\u6CA1\u6709\u7BA1\u7406\u6743\u9650" }, 404);
      return send3(c, { success: true });
    } catch (error) {
      return send3(c, { error: "\u9898\u5E93\u5220\u9664\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/attempts", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "stats");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    if (!Array.isArray(body2?.results)) return send3(c, { error: "\u7B54\u9898\u7EDF\u8BA1\u683C\u5F0F\u4E0D\u6B63\u786E" }, 400);
    try {
      const db = c.env.DB;
      const bank = await getAccessibleBank(db, uid, bankId);
      if (!bank) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
      const privacy = c.get("privacy") || {};
      const enabled = privacy.shareStats === true && typeof privacy.statsEpoch === "string" && privacy.statsEpoch.length > 0;
      const userHash = enabled ? await hashText("qbank-private-bank-stats:v1:" + bankId + ":" + uid + ":" + String(c.env.JWT_SECRET || "")) : null;
      const ack = [], rows = [], seen = /* @__PURE__ */ new Set();
      const prefix = "PRV-" + bankId + "-Q";
      for (const item of body2.results.slice(0, 100)) {
        if (!item || typeof item.attemptId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.attemptId) || typeof item.questionId !== "string" || item.questionId.length > 160 || typeof item.isCorrect !== "boolean") continue;
        if (seen.has(item.attemptId)) continue;
        seen.add(item.attemptId);
        if (!item.questionId.startsWith(prefix) || !/^[1-9][0-9]*$/.test(item.questionId.slice(prefix.length))) continue;
        ack.push(item.attemptId);
        if (enabled && item.statsEpoch === privacy.statsEpoch && Number.isSafeInteger(Number(item.version)) && Number(item.version) === Number(bank.version)) rows.push([bankId, item.attemptId, item.questionId, userHash, item.isCorrect ? 1 : 0]);
      }
      const statements = [];
      for (let i = 0; i < rows.length; i += 15) {
        const chunk = rows.slice(i, i + 15);
        statements.push(db.prepare(
          "INSERT INTO PrivateBankAttemptReceipts(bank_id,attempt_id,question_id,user_hash,is_correct) VALUES " + chunk.map(() => "(?,?,?,?,?)").join(",") + " ON CONFLICT(bank_id,attempt_id) DO NOTHING"
        ).bind(...chunk.flat()));
      }
      if (statements.length) await db.batch(statements);
      return send3(c, { success: true, statsAck: ack });
    } catch (error) {
      console.error("[private bank stats]", error?.message || error);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u7EDF\u8BA1\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.get("/api/private-banks/:bankId/ranking", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "read");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
    try {
      const db = c.env.DB;
      if (!await getAccessibleBank(db, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
      const rawLimit = Number.parseInt(c.req.query("limit") || "20", 10);
      const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 20;
      const result = await db.prepare(
        "SELECT question_id,COUNT(*) AS total_attempts,SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END) AS error_count,COUNT(DISTINCT user_hash) AS user_count FROM PrivateBankAttemptReceipts WHERE bank_id=? GROUP BY question_id HAVING SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END)>0 ORDER BY SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END) DESC,(1.0*SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END)/NULLIF(COUNT(*),0)) DESC,COUNT(*) DESC LIMIT ?"
      ).bind(bankId, limit).all();
      return send3(c, { success: true, ranking: (result.results || []).map((item, index) => ({
        rank: index + 1,
        questionId: item.question_id,
        errorCount: Number(item.error_count) || 0,
        totalAttempts: Number(item.total_attempts) || 0,
        errorRate: item.total_attempts > 0 ? Math.round(item.error_count / item.total_attempts * 100) : 0,
        userCount: Number(item.user_count) || 0
      })) });
    } catch (error) {
      console.error("[private bank ranking]", error?.message || error);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u6613\u9519\u699C\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/offline-lease", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "read");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    if (typeof body2?.deviceId !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body2.deviceId)) return send3(c, { error: "\u8BBE\u5907\u79BB\u7EBF\u6807\u8BC6\u4E0D\u6B63\u786E" }, 400);
    let clientPublicKey;
    try {
      clientPublicKey = fromBase64Url(body2?.clientPublicKey);
    } catch (error) {
      return send3(c, { error: error.message }, 400);
    }
    if (clientPublicKey.length !== 65) return send3(c, { error: "\u8BBE\u5907\u516C\u94A5\u957F\u5EA6\u4E0D\u6B63\u786E" }, 400);
    const actualDeviceId = await deviceIdForPublicKey(clientPublicKey);
    if (actualDeviceId !== body2.deviceId) return send3(c, { error: "\u8BBE\u5907\u79BB\u7EBF\u6807\u8BC6\u4E0E\u8BBE\u5907\u516C\u94A5\u4E0D\u5339\u914D" }, 400);
    try {
      try {
        await crypto.subtle.importKey("raw", clientPublicKey, { name: "ECDH", namedCurve: "P-256" }, false, []);
      } catch {
        return send3(c, { error: "\u8BBE\u5907\u516C\u94A5\u65E0\u6548" }, 400);
      }
      const row = await getAccessibleBankVersion(c.env.DB, uid, bankId);
      if (!row) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
      const version3 = Number(row.version) || 1;
      const privateKey = await getServerPrivateKey(c.env);
      const offlineLease = await issueOfflineLease(c.env, privateKey, { bankId, userId: uid, version: version3, deviceId: actualDeviceId });
      return send3(c, { success: true, bankId, version: version3, offlineLease });
    } catch (error) {
      console.error("[private bank offline lease refresh]", error?.name || "Error", error?.message || String(error));
      if (String(error.message || "").includes("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E")) return send3(c, { error: error.message }, 503);
      return send3(c, { error: "\u79BB\u7EBF\u6388\u6743\u7EED\u671F\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.post("/api/private-banks/:bankId/session", async (c) => {
    const uid = c.get("user")?.id, bankId = c.req.param("bankId");
    if (!Number.isSafeInteger(uid) || uid <= 0) return send3(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const limited = await checkRateLimit(c, "read");
    if (limited) return limited;
    if (!BANK_ID.test(bankId || "")) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send3(c, { error: "\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const sessionId = body2?.sessionId;
    if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) return send3(c, { error: "\u4E00\u6B21\u6027\u4F1A\u8BDD\u7F16\u53F7\u4E0D\u6B63\u786E" }, 400);
    let clientPublicKey;
    try {
      clientPublicKey = fromBase64Url(body2?.clientPublicKey);
    } catch (error) {
      return send3(c, { error: error.message }, 400);
    }
    let deviceId = null;
    if (body2?.deviceId !== void 0) {
      if (typeof body2.deviceId !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body2.deviceId)) return send3(c, { error: "\u8BBE\u5907\u79BB\u7EBF\u6807\u8BC6\u4E0D\u6B63\u786E" }, 400);
      deviceId = await deviceIdForPublicKey(clientPublicKey);
      if (deviceId !== body2.deviceId) return send3(c, { error: "\u8BBE\u5907\u79BB\u7EBF\u6807\u8BC6\u4E0E\u8BFB\u53D6\u516C\u94A5\u4E0D\u5339\u914D" }, 400);
    }
    let stage = "load-authorized-bank";
    try {
      const db = c.env.DB;
      const row = await getAccessibleBank(db, uid, bankId);
      if (!row) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
      stage = "load-server-private-key";
      const privateKey = await getServerPrivateKey(c.env);
      stage = "import-client-public-key";
      let clientPublic;
      try {
        clientPublic = await crypto.subtle.importKey("raw", clientPublicKey, { name: "ECDH", namedCurve: "P-256" }, false, []);
      } catch (error) {
        console.warn("[private bank session client key rejected]", error?.name || "Error", error?.message || String(error));
        return send3(c, { error: "\u6D4F\u89C8\u5668\u751F\u6210\u7684\u672C\u6B21\u8BFB\u53D6\u516C\u94A5\u65E0\u6548\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5" }, 400);
      }
      const sessionHash = await hashText(sessionId);
      const expiresAt = new Date(Date.now() + 2 * 6e4).toISOString();
      const version3 = Number(row.version) || 1;
      stage = "unwrap-upload-content-key";
      const uploadKey = await deriveWrappingKey(privateKey, asBytes(row.upload_public_key), asBytes(row.upload_salt), uploadInfo(bankId, version3));
      const rawContentKey = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: asBytes(row.upload_wrap_iv), additionalData: uploadKeyAad(bankId, version3) },
        uploadKey,
        asBytes(row.wrapped_content_key)
      );
      try {
        if (rawContentKey.byteLength !== 32) return send3(c, { error: "\u9898\u5E93\u5BC6\u94A5\u6570\u636E\u635F\u574F" }, 503);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const wrapIv = crypto.getRandomValues(new Uint8Array(12));
        stage = "wrap-content-key-for-client-session";
        const sessionKey = await deriveWrappingKeyFromPublicKey(privateKey, clientPublic, salt, downloadInfo(bankId, version3, sessionId, expiresAt));
        const wrappedKey = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv: wrapIv, additionalData: downloadKeyAad(bankId, version3, sessionId, expiresAt) },
          sessionKey,
          rawContentKey
        );
        stage = "persist-one-time-session";
        const inserted = await db.prepare(
          "INSERT INTO PrivateBankSessions(session_id_hash,user_id,bank_id,expires_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))) ON CONFLICT(session_id_hash) DO NOTHING"
        ).bind(sessionHash, uid, bankId, expiresAt, bankId, uid, uid).run();
        if (Number(inserted.meta?.changes) !== 1) {
          if (!await hasAccessibleBank(db, uid, bankId)) return send3(c, { error: "\u9898\u5E93\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u8BBF\u95EE" }, 404);
          return send3(c, { error: "\u672C\u6B21\u89E3\u5BC6\u4F1A\u8BDD\u5DF2\u7ECF\u4F7F\u7528\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u9898\u5E93" }, 409);
        }
        let offlineLease = null;
        if (deviceId) {
          try {
            offlineLease = await issueOfflineLease(c.env, privateKey, { bankId, userId: uid, version: version3, deviceId });
          } catch (error) {
            console.error("[private bank offline lease]", error?.name || "Error", error?.message || String(error));
          }
        }
        return send3(c, {
          success: true,
          bank: bankMeta(row, uid),
          sessionId,
          version: version3,
          wrapSalt: toBase64(salt),
          wrapIv: toBase64(wrapIv),
          wrappedKey: toBase64(new Uint8Array(wrappedKey)),
          payloadIv: toBase64(asBytes(row.payload_iv)),
          ciphertext: toBase64(asBytes(row.payload_ciphertext)),
          payloadBytes: Number(row.payload_bytes) || 0,
          expiresAt,
          offlineLease
        });
      } finally {
        new Uint8Array(rawContentKey).fill(0);
      }
    } catch (error) {
      console.error("[private bank encrypted read]", stage, error?.name || "Error", error?.message || String(error));
      if (String(error.message || "").includes("\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u5BC6\u94A5\u672A\u914D\u7F6E")) return send3(c, { error: error.message }, 503);
      return send3(c, { error: "\u79C1\u6709\u9898\u5E93\u52A0\u5BC6\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
}
__name(registerPrivateBankRoutes, "registerPrivateBankRoutes");

// src/announcements.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var text = /* @__PURE__ */ __name((value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "", "text");
var httpsUrl = /* @__PURE__ */ __name((value) => {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url2 = new URL(value);
    return url2.protocol === "https:" ? url2.href : null;
  } catch {
    return null;
  }
}, "httpsUrl");
function parseAnnouncements(raw2, now = Date.now()) {
  if (raw2 == null || raw2 === "") return [];
  let parsed;
  try {
    parsed = JSON.parse(raw2);
  } catch {
    throw new Error("\u516C\u544A\u914D\u7F6E\u4E0D\u662F\u6709\u6548 JSON");
  }
  if (!Array.isArray(parsed)) throw new Error("\u516C\u544A\u914D\u7F6E\u5FC5\u987B\u662F JSON \u6570\u7EC4");
  const seen = /* @__PURE__ */ new Set();
  return parsed.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) || item.enabled === false) return [];
    const id = text(item.id, 80);
    const title2 = text(item.title, 160);
    const content = text(item.content, 6e3);
    const placement = item.placement === "modal" || item.placement === "banner" ? item.placement : null;
    if (!id || !title2 || !content || !placement || seen.has(id)) return [];
    const startAt = item.startAt == null || item.startAt === "" ? null : Date.parse(item.startAt);
    const endAt = item.endAt == null || item.endAt === "" ? null : Date.parse(item.endAt);
    if (startAt !== null && (!Number.isFinite(startAt) || now < startAt) || endAt !== null && (!Number.isFinite(endAt) || now >= endAt)) return [];
    seen.add(id);
    const level = ["info", "warning", "urgent"].includes(item.level) ? item.level : "warning";
    const priority = Number(item.priority);
    const footerLinkUrl = httpsUrl(item.footerLinkUrl);
    return [{
      id,
      title: title2,
      content,
      emphasis: text(item.emphasis, 2e3),
      level,
      placement,
      courseId: text(item.courseId, 100) || null,
      dateLabel: text(item.dateLabel, 80),
      footerText: text(item.footerText, 500),
      footerLinkText: footerLinkUrl ? text(item.footerLinkText, 100) : "",
      footerLinkUrl,
      showHanziChanges: item.showHanziChanges === true,
      rememberDismissal: item.rememberDismissal !== false,
      priority: Number.isFinite(priority) ? Math.max(-1e3, Math.min(1e3, priority)) : 0,
      startAt: item.startAt == null || item.startAt === "" ? null : String(item.startAt),
      endAt: item.endAt == null || item.endAt === "" ? null : String(item.endAt)
    }];
  }).sort((a, b) => b.priority - a.priority);
}
__name(parseAnnouncements, "parseAnnouncements");
function registerAnnouncementRoutes(app2) {
  app2.get("/api/announcements", async (c) => {
    try {
      const row = await c.env.DB.prepare(
        "SELECT value, updated_at FROM SystemConfig WHERE key = ?"
      ).bind("announcements").first();
      const announcements = parseAnnouncements(row?.value, Date.now());
      c.header("Cache-Control", "public, max-age=300");
      return c.json({
        success: true,
        announcements,
        updatedAt: row?.updated_at || null
      });
    } catch (error) {
      console.error("[Announcements Error]", error?.message || error);
      c.header("Cache-Control", "no-store");
      return c.json({ success: false, error: "\u516C\u544A\u670D\u52A1\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
}
__name(registerAnnouncementRoutes, "registerAnnouncementRoutes");

// src/question-corrections.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var correctionIds = {
  ...Object.fromEntries(["cql-hanzi", "cql-career", "cql-sociology"].map((id) => [id, new RegExp("^CQL-" + id.slice(4).toUpperCase() + "-\\d+$")])),
  innovation: /^(L[1-7]-\d+|OLD-99-\d+)$/,
  maogai: /^MG-\d+$/,
  "hgdmy-maogai": /^HGD-MG-\d+$/,
  "english-culture": /^ENG-CUL-\d+$/,
  "cultural-relics": /^RELICS-\d+$/,
  microfilm: /^MICROFILM-[1-9]\d*$/,
  ...Object.fromEntries(["sizheng", "mayuan", "jingang", "xigai", "xingce", "gongtongti"].map((s) => ["hgdmy-" + s, new RegExp("^HGD-" + s.toUpperCase() + "-Q\\d+$")]))
};
var uuid = /^[a-f0-9-]{36}$/;
var send4 = /* @__PURE__ */ __name((c, data, status = 200) => {
  c.header("Cache-Control", "no-store");
  return c.json(data, status);
}, "send");
var clean = /* @__PURE__ */ __name((value, max) => typeof value === "string" && value.length <= max ? value.trim() : null, "clean");
var publicText = /* @__PURE__ */ __name((s) => !/[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s) && !/(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i.test(s), "publicText");
function validateCorrection(b, communityRegistered = false) {
  if (!b || typeof b.questionId !== "string" || b.publishConsent !== true) return null;
  if (!(Object.hasOwn(correctionIds, b.subject) && (correctionIds[b.subject].test(b.questionId) || supplementBelongs(b.subject, b.questionId))) && !(communityRegistered && (communityQuestionBelongs(b.subject, b.questionId) || supplementBelongs(b.subject, b.questionId)))) return null;
  const stem = clean(b.stem, 8e3), original = clean(b.original, 2e4), proposed = clean(b.proposed, 5e3), reason = clean(b.reason, 1e3), alias = clean(b.contributor, 24);
  if (!stem || original === null || !reason || alias === null || !publicText(reason)) return null;
  let saved = proposed;
  if (b.correction !== void 0) {
    const typed = validateTypedCorrection(b.correction, stem, original);
    if (!typed) return null;
    saved = encodeCorrection(typed);
    if (saved.length > 125e3) return null;
  } else if (!proposed || proposed === original || !publicText(proposed) || proposed.startsWith(CORRECTION_PREFIX)) return null;
  if (alias && (!/^[\p{L}\p{N}_ -]{1,24}$/u.test(alias) || /\d{8,}/.test(alias))) return null;
  return { stem, original, proposed: saved, reason, contributor: alias || "\u533F\u540D\u7528\u6237" };
}
__name(validateCorrection, "validateCorrection");
var BodyError = class extends Error {
  static {
    __name(this, "BodyError");
  }
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
async function readBody(c) {
  const body2 = await c.req.text();
  if (body2.length > 16e4) throw new BodyError("\u8BF7\u6C42\u4F53\u8FC7\u5927", 413);
  try {
    return JSON.parse(body2);
  } catch {
    throw new BodyError("\u65E0\u6548\u8BF7\u6C42\u4F53", 400);
  }
}
__name(readBody, "readBody");
async function isJob(c) {
  const secret = c.env.QBANK_CORRECTION_SECRET, provided = c.req.header("Authorization") || "";
  if (typeof secret !== "string" || secret.length < 32 || !provided.startsWith("Bearer ") || provided.length > 4096) return false;
  const digest = /* @__PURE__ */ __name(async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x))), "digest");
  const [a, b] = await Promise.all([digest(secret), digest(provided.slice(7))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(isJob, "isJob");
var fields = "id,subject,question_id,stem,original,proposed,reason,contributor,status,batch_key,pr_number,created_at";
function registerCorrectionRoutes(app2) {
  app2.post("/api/question-corrections", async (c) => {
    const uid = c.get("user")?.id;
    try {
      const b = await readBody(c), v = validateCorrection(b, await registeredCommunitySubject(b?.subject));
      if (!v) return send4(c, { error: "\u8BF7\u586B\u5199\u6709\u6548\u52D8\u8BEF\u3001\u7406\u7531\u53CA\u516C\u5F00\u786E\u8BA4\uFF1B\u4E0D\u5F97\u5305\u542B\u4E2A\u4EBA\u4FE1\u606F\u3001\u94FE\u63A5\u6216 HTML" }, 400);
      const id = crypto.randomUUID();
      const r = await c.env.DB.prepare("INSERT OR IGNORE INTO QuestionCorrections(id,user_id,subject,question_id,stem,original,proposed,reason,contributor) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM QuestionCorrections WHERE user_id=? AND created_at>datetime('now','-1 day'))<10").bind(id, uid, b.subject, b.questionId, v.stem, v.original, v.proposed, v.reason, v.contributor, uid).run();
      if (r.meta.changes !== 1) return send4(c, { error: "\u540C\u4E00\u9898\u5DF2\u6709\u5F85\u5904\u7406\u52D8\u8BEF\uFF0C\u6216\u4ECA\u65E5\u63D0\u4EA4\u6B21\u6570\u5DF2\u8FBE\u4E0A\u9650\uFF0810\u6761\uFF09" }, 409);
      return send4(c, { success: true, id }, 201);
    } catch (err) {
      if (err instanceof BodyError) return send4(c, { error: err.message }, err.status);
      return send4(c, { error: "\u6682\u65F6\u65E0\u6CD5\u63D0\u4EA4\u52D8\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/question-corrections", async (c) => {
    try {
      const r = await c.env.DB.prepare("SELECT id,subject,question_id,stem,contributor,status,pr_number,created_at,proposed FROM QuestionCorrections WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(c.get("user")?.id).all();
      return send4(c, { items: (r.results || []).map(({ proposed, ...row }) => ({ ...row, kind: correctionKind(proposed) })) });
    } catch {
      return send4(c, { error: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u52D8\u8BEF" }, 503);
    }
  });
  app2.post("/api/question-corrections/cancel", async (c) => {
    try {
      const b = await readBody(c);
      if (!uuid.test(b?.id)) return send4(c, { error: "\u65E0\u6548\u8BB0\u5F55" }, 400);
      const r = await c.env.DB.prepare("UPDATE QuestionCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id, c.get("user")?.id).run();
      return r.meta.changes === 1 ? send4(c, { success: true }) : send4(c, { error: "\u5DF2\u8FDB\u5165\u5904\u7406\u6216\u4E0D\u5C5E\u4E8E\u5F53\u524D\u8D26\u53F7\uFF0C\u8BF7\u8054\u7CFB\u7EF4\u62A4\u8005" }, 409);
    } catch (err) {
      if (err instanceof BodyError) return send4(c, { error: err.message }, err.status);
      return send4(c, { error: "\u64A4\u56DE\u672A\u786E\u8BA4" }, 503);
    }
  });
  app2.get("/api/correction-jobs", async (c) => {
    if (!await isJob(c)) return send4(c, { error: "Unauthorized" }, 401);
    try {
      const active = await c.env.DB.prepare("SELECT " + fields + " FROM QuestionCorrections WHERE status IN ('processing','review') ORDER BY created_at LIMIT 500").all();
      const pending2 = await c.env.DB.prepare("SELECT " + fields + " FROM QuestionCorrections WHERE status='pending' ORDER BY created_at LIMIT 100").all();
      return send4(c, { items: [...active.results || [], ...pending2.results || []] });
    } catch {
      return send4(c, { error: "Queue unavailable" }, 503);
    }
  });
  app2.post("/api/correction-jobs", async (c) => {
    if (!await isJob(c)) return send4(c, { error: "Unauthorized" }, 401);
    try {
      const b = await readBody(c), ids = b?.ids;
      if (!Array.isArray(ids) || !ids.length || ids.length > 20 || ids.some((id) => !uuid.test(id))) return send4(c, { error: "Invalid IDs" }, 400);
      const db = c.env.DB;
      if (b.action === "claim" && uuid.test(b.batch)) {
        await db.batch(ids.map((id) => db.prepare("UPDATE QuestionCorrections SET status='processing',batch_key=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch, id)));
        const r = await db.prepare("SELECT " + fields + " FROM QuestionCorrections WHERE batch_key=? AND status='processing' ORDER BY created_at").bind(b.batch).all();
        return send4(c, { items: r.results || [] });
      }
      if (b.action === "check" && uuid.test(b.batch)) {
        const r = await db.prepare("SELECT id FROM QuestionCorrections WHERE batch_key=? AND status='processing' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch).all();
        return send4(c, { active: (r.results || []).map((x) => x.id) });
      }
      if (b.action === "status" && ["review", "merged", "closed", "conflict"].includes(b.status) && (b.status === "conflict" || Number.isSafeInteger(b.pr) && b.pr > 0)) {
        await db.batch(ids.map((id) => db.prepare("UPDATE QuestionCorrections SET status=?,pr_number=COALESCE(?,pr_number),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review')").bind(b.status, b.pr || null, id)));
        return send4(c, { success: true });
      }
      return send4(c, { error: "Invalid action" }, 400);
    } catch (err) {
      if (err instanceof BodyError) return send4(c, { error: err.message }, err.status);
      return send4(c, { error: "Queue update failed" }, 503);
    }
  });
}
__name(registerCorrectionRoutes, "registerCorrectionRoutes");

// src/site-feedback.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// ../hfut-quiz_cf/src/utils/feedbackContract.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var GITHUB_REPO_URL = "https://github.com/Junpgle/HFUT-QuestionBank";
var GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
var GITHUB_NEW_ISSUE_URL = `${GITHUB_REPO_URL}/issues/new/choose`;
var FEEDBACK_TYPES = Object.freeze({
  bug: "\u95EE\u9898\u53CD\u9988",
  feature: "\u529F\u80FD\u5EFA\u8BAE",
  other: "\u5176\u4ED6\u53CD\u9988"
});
var FEEDBACK_TYPE_KEYS = Object.freeze(Object.keys(FEEDBACK_TYPES));
var FEEDBACK_TITLE_MIN = 4;
var FEEDBACK_TITLE_MAX = 80;
var FEEDBACK_DESC_MIN = 10;
var FEEDBACK_DESC_MAX = 2e3;
var FEEDBACK_STEPS_MAX = 1e3;
var FEEDBACK_PAGE_PATH_MAX = 120;
var FEEDBACK_ENV_MAX = 200;
var FEEDBACK_CONTRIBUTOR_MAX = 24;
var FEEDBACK_STATUS_META = Object.freeze({
  pending: { label: "\u6392\u961F\u53D1\u5E03\u4E2D", tone: "amber" },
  processing: { label: "\u6B63\u5728\u521B\u5EFA Issue", tone: "blue" },
  open: { label: "\u5DF2\u516C\u5F00 Issue", tone: "emerald" },
  closed: { label: "\u5DF2\u5173\u95ED", tone: "slate" },
  failed: { label: "\u53D1\u5E03\u5931\u8D25", tone: "red" },
  cancelled: { label: "\u5DF2\u64A4\u56DE", tone: "slate" }
});
var PUBLIC_TEXT_FORBIDDEN = /[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u;
var PUBLIC_TEXT_LINKS_OR_PHONE = /(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i;
var PAGE_PATH_PATTERN = /^[#/?a-zA-Z0-9._=&-]{0,120}$/;
var CONTRIBUTOR_PATTERN = /^[\p{L}\p{N}_ -]{1,24}$/u;
function publicFeedbackText(value) {
  if (typeof value !== "string") return false;
  return !PUBLIC_TEXT_FORBIDDEN.test(value) && !PUBLIC_TEXT_LINKS_OR_PHONE.test(value);
}
__name(publicFeedbackText, "publicFeedbackText");
var trimText = /* @__PURE__ */ __name((value, max) => typeof value === "string" && value.length <= max ? value.trim() : null, "trimText");
function validateFeedbackInput(input) {
  if (!input || typeof input !== "object") return null;
  if (!FEEDBACK_TYPE_KEYS.includes(input.type)) return null;
  if (input.publishConsent !== true) return null;
  const title2 = trimText(input.title, FEEDBACK_TITLE_MAX);
  const description = trimText(input.description, FEEDBACK_DESC_MAX);
  const steps = input.steps === void 0 ? "" : trimText(input.steps, FEEDBACK_STEPS_MAX);
  const pagePath = input.pagePath === void 0 ? "" : trimText(input.pagePath, FEEDBACK_PAGE_PATH_MAX);
  const environment = input.environment === void 0 ? "" : trimText(input.environment, FEEDBACK_ENV_MAX);
  const rawContributor = input.contributor === void 0 ? "" : trimText(input.contributor, FEEDBACK_CONTRIBUTOR_MAX);
  if (!title2 || title2.length < FEEDBACK_TITLE_MIN || !publicFeedbackText(title2)) return null;
  if (!description || description.length < FEEDBACK_DESC_MIN || !publicFeedbackText(description)) return null;
  if (steps === null || steps && !publicFeedbackText(steps)) return null;
  if (pagePath === null || pagePath && !PAGE_PATH_PATTERN.test(pagePath)) return null;
  if (environment === null || environment && !publicFeedbackText(environment)) return null;
  if (rawContributor === null) return null;
  if (rawContributor && (!CONTRIBUTOR_PATTERN.test(rawContributor) || /\d{8,}/.test(rawContributor))) return null;
  return {
    type: input.type,
    title: title2,
    description,
    steps,
    pagePath,
    environment,
    contributor: rawContributor || "\u533F\u540D\u7528\u6237"
  };
}
__name(validateFeedbackInput, "validateFeedbackInput");

// src/site-feedback.js
var uuid2 = /^[a-f0-9-]{36}$/;
var encoder3 = new TextEncoder();
var send5 = /* @__PURE__ */ __name((c, data, status = 200) => {
  c.header("Cache-Control", "no-store");
  return c.json(data, status);
}, "send");
var BodyError2 = class extends Error {
  static {
    __name(this, "BodyError");
  }
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
async function readBody2(c, max = 16e3) {
  const length = Number(c.req.header("Content-Length") || 0);
  if (length > max) throw new BodyError2("\u8BF7\u6C42\u4F53\u8FC7\u5927", 413);
  const raw2 = await c.req.text();
  if (encoder3.encode(raw2).length > max) throw new BodyError2("\u8BF7\u6C42\u4F53\u8FC7\u5927", 413);
  try {
    return JSON.parse(raw2);
  } catch {
    throw new BodyError2("\u65E0\u6548\u8BF7\u6C42\u4F53", 400);
  }
}
__name(readBody2, "readBody");
async function isJob2(c) {
  const secret = c.env.QBANK_CORRECTION_SECRET;
  const provided = c.req.header("Authorization") || "";
  if (typeof secret !== "string" || secret.length < 32 || !provided.startsWith("Bearer ") || provided.length > 4096) return false;
  const digest = /* @__PURE__ */ __name(async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder3.encode(x))), "digest");
  const [a, b] = await Promise.all([digest(secret), digest(provided.slice(7))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(isJob2, "isJob");
var jobFields = "id,type,title,description,steps,page_path,environment,contributor,status,batch_key,issue_number,created_at";
var ownerFields2 = "id,type,title,contributor,status,issue_number,created_at,updated_at";
function registerFeedbackRoutes(app2, { dispatch = dispatchSiteFeedback } = {}) {
  app2.post("/api/feedback", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send5(c, { error: "\u8BF7\u5148\u767B\u5F55\u540E\u518D\u63D0\u4EA4\u53CD\u9988" }, 401);
    try {
      const b = await readBody2(c);
      const v = validateFeedbackInput(b);
      if (!v) return send5(c, { error: "\u8BF7\u586B\u5199\u6709\u6548\u7684\u53CD\u9988\u5185\u5BB9\u5E76\u52FE\u9009\u516C\u5F00\u786E\u8BA4\uFF1B\u4E0D\u5F97\u5305\u542B\u94FE\u63A5\u3001\u624B\u673A\u53F7\u3001@\u63D0\u53CA\u6216 HTML" }, 400);
      const id = crypto.randomUUID();
      const r = await c.env.DB.prepare(
        "INSERT INTO SiteFeedback(id,user_id,type,title,description,steps,page_path,environment,contributor) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM SiteFeedback WHERE user_id=? AND created_at>datetime('now','-1 day'))<5 AND NOT EXISTS(SELECT 1 FROM SiteFeedback WHERE user_id=? AND title=? AND status IN ('pending','processing'))"
      ).bind(id, uid, v.type, v.title, v.description, v.steps, v.pagePath, v.environment, v.contributor, uid, uid, v.title).run();
      if (r.meta.changes !== 1) {
        return send5(c, { error: "\u5DF2\u6709\u76F8\u540C\u6807\u9898\u7684\u5F85\u5904\u7406\u53CD\u9988\uFF0C\u6216\u4ECA\u65E5\u63D0\u4EA4\u6B21\u6570\u5DF2\u8FBE\u4E0A\u9650\uFF085 \u6761\uFF09" }, 409);
      }
      let issueTrigger = "manual";
      try {
        issueTrigger = await dispatch(c.env);
      } catch {
      }
      return send5(c, { success: true, id, issueTrigger }, 201);
    } catch (err) {
      if (err instanceof BodyError2) return send5(c, { error: err.message }, err.status);
      return send5(c, { error: "\u6682\u65F6\u65E0\u6CD5\u63D0\u4EA4\u53CD\u9988\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/feedback", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send5(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    try {
      const r = await c.env.DB.prepare("SELECT " + ownerFields2 + " FROM SiteFeedback WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(uid).all();
      return send5(c, { items: r.results || [] });
    } catch {
      return send5(c, { error: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u53CD\u9988\u8BB0\u5F55" }, 503);
    }
  });
  app2.post("/api/feedback/cancel", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send5(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    try {
      const b = await readBody2(c, 1e3);
      if (!uuid2.test(b?.id || "")) return send5(c, { error: "\u65E0\u6548\u8BB0\u5F55" }, 400);
      const r = await c.env.DB.prepare("UPDATE SiteFeedback SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id, uid).run();
      return r.meta.changes === 1 ? send5(c, { success: true }) : send5(c, { error: "\u53CD\u9988\u5DF2\u8FDB\u5165\u5904\u7406\u6216\u4E0D\u5C5E\u4E8E\u5F53\u524D\u8D26\u53F7\uFF0C\u65E0\u6CD5\u64A4\u56DE" }, 409);
    } catch (err) {
      if (err instanceof BodyError2) return send5(c, { error: err.message }, err.status);
      return send5(c, { error: "\u64A4\u56DE\u672A\u786E\u8BA4" }, 503);
    }
  });
  app2.get("/api/feedback-jobs", async (c) => {
    if (!await isJob2(c)) return send5(c, { error: "Unauthorized" }, 401);
    try {
      const active = await c.env.DB.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE status IN ('processing','open') ORDER BY created_at LIMIT 200").all();
      const pending2 = await c.env.DB.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE status='pending' ORDER BY created_at LIMIT 20").all();
      return send5(c, { items: [...active.results || [], ...pending2.results || []] });
    } catch {
      return send5(c, { error: "Queue unavailable" }, 503);
    }
  });
  app2.post("/api/feedback-jobs", async (c) => {
    if (!await isJob2(c)) return send5(c, { error: "Unauthorized" }, 401);
    try {
      const b = await readBody2(c, 32e3);
      const ids = b?.ids;
      if (!Array.isArray(ids) || !ids.length || ids.length > 20 || ids.some((id) => !uuid2.test(id))) {
        return send5(c, { error: "Invalid IDs" }, 400);
      }
      const db = c.env.DB;
      if (b.action === "claim" && uuid2.test(b.batch || "")) {
        await db.batch(ids.map((id) => db.prepare(
          "UPDATE SiteFeedback SET status='processing',batch_key=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=SiteFeedback.user_id AND w.resumed_at IS NULL)"
        ).bind(b.batch, id)));
        const r = await db.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE batch_key=? AND status='processing' ORDER BY created_at").bind(b.batch).all();
        return send5(c, { items: r.results || [] });
      }
      if (b.action === "check" && uuid2.test(b.batch || "")) {
        const r = await db.prepare(
          "SELECT id FROM SiteFeedback WHERE batch_key=? AND status='processing' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=SiteFeedback.user_id AND w.resumed_at IS NULL)"
        ).bind(b.batch).all();
        return send5(c, { active: (r.results || []).map((x) => x.id) });
      }
      if (b.action === "status" && ["open", "closed", "failed"].includes(b.status) && (b.status !== "open" || Number.isSafeInteger(b.issueNumber) && b.issueNumber > 0) && (b.issueNumber === void 0 || b.issueNumber === null || Number.isSafeInteger(b.issueNumber) && b.issueNumber > 0)) {
        await db.batch(ids.map((id) => db.prepare(
          "UPDATE SiteFeedback SET status=?,issue_number=COALESCE(?,issue_number),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','open')"
        ).bind(b.status, b.issueNumber || null, id)));
        return send5(c, { success: true });
      }
      return send5(c, { error: "Invalid action" }, 400);
    } catch (err) {
      if (err instanceof BodyError2) return send5(c, { error: err.message }, err.status);
      return send5(c, { error: "Queue update failed" }, 503);
    }
  });
}
__name(registerFeedbackRoutes, "registerFeedbackRoutes");

// src/site-metrics.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var allowedOrigins = /* @__PURE__ */ new Set(["https://qbank.junpgle.me", "https://cxcy.junpgle.me"]);
var uuid3 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var chinaDay = /* @__PURE__ */ __name((now = Date.now()) => new Date(now + 8 * 36e5).toISOString().slice(0, 10), "chinaDay");
function isLocalMetricsOrigin(origin) {
  try {
    const url2 = new URL(origin);
    return ["http:", "https:"].includes(url2.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(url2.hostname) && url2.origin === origin;
  } catch {
    return false;
  }
}
__name(isLocalMetricsOrigin, "isLocalMetricsOrigin");
var ONLINE_TTL = 3e5;
var onlineSelect = "SELECT online_count,online_refreshed_at FROM SiteMetricTotals WHERE id=1";
var firstRow = /* @__PURE__ */ __name((r) => r?.results?.[0], "firstRow");
function requireTotals(row) {
  if (!row) throw Error("SiteMetricTotals missing; apply migration 0012");
  return row;
}
__name(requireTotals, "requireTotals");
async function resolveOnlineCount(db, row, now) {
  requireTotals(row);
  if (Number(row.online_refreshed_at) > now - ONLINE_TTL) return Number(row.online_count);
  const threshold = new Date(now - 18e4).toISOString();
  const [, snapshot] = await db.batch([
    db.prepare("UPDATE SiteMetricTotals SET online_count=(SELECT COUNT(*) FROM UserPresence WHERE last_seen>?),online_refreshed_at=? WHERE id=1 AND online_refreshed_at<=?").bind(threshold, now, now - ONLINE_TTL),
    db.prepare(onlineSelect)
  ]);
  return Number(requireTotals(firstRow(snapshot)).online_count);
}
__name(resolveOnlineCount, "resolveOnlineCount");
async function readOnlineCount(db, now = Date.now()) {
  const [snapshot] = await db.batch([db.prepare(onlineSelect)]);
  return resolveOnlineCount(db, firstRow(snapshot), now);
}
__name(readOnlineCount, "readOnlineCount");
async function collectMetrics(db, now, visitId = null, visitorId = null) {
  const day2 = chinaDay(now), statements = [];
  if (visitId) statements.push(db.prepare("INSERT INTO SitePageViews(visit_id,day) VALUES(?,?) ON CONFLICT(visit_id) DO NOTHING").bind(visitId, day2));
  if (visitorId) statements.push(db.prepare("INSERT INTO SiteDailyVisitors(day,visitor_id) VALUES(?,?) ON CONFLICT(day,visitor_id) DO NOTHING").bind(day2, visitorId));
  const offset = statements.length;
  statements.push(db.prepare("SELECT t.registered_count,t.measured_page_views,t.online_count,t.online_refreshed_at,COALESCE(d.page_views,0) AS today_views,COALESCE(d.unique_visitors,0) AS today_visitors,(SELECT value FROM SystemConfig WHERE key='historical_page_views_estimate') AS historical_estimate FROM SiteMetricTotals t LEFT JOIN SiteDailyMetrics d ON d.day=? WHERE t.id=1").bind(day2));
  const result = await db.batch(statements);
  const row = requireTotals(firstRow(result[offset]));
  const rawEstimate = Number(row.historical_estimate ?? 0);
  const historicalPageViewsEstimate = Number.isSafeInteger(rawEstimate) && rawEstimate >= 0 ? rawEstimate : 0;
  const measuredPageViews = Number(row.measured_page_views);
  return { day: day2, pageViews: Number(row.today_views), todayVisitors: Number(row.today_visitors), totalPageViews: measuredPageViews + historicalPageViewsEstimate, measuredPageViews, historicalPageViewsEstimate, registeredCount: Number(row.registered_count), onlineCount: await resolveOnlineCount(db, row, now) };
}
__name(collectMetrics, "collectMetrics");
function recordSiteVisit(db, id, now = Date.now(), visitorId = id) {
  if (typeof id !== "string" || !uuid3.test(id) || typeof visitorId !== "string" || !uuid3.test(visitorId)) return Promise.reject(Error("invalid visit or visitor id"));
  return collectMetrics(db, now, id, visitorId);
}
__name(recordSiteVisit, "recordSiteVisit");
function readSiteMetrics(db, now = Date.now()) {
  return collectMetrics(db, now);
}
__name(readSiteMetrics, "readSiteMetrics");
function invalidateRegisteredCount(_db) {
}
__name(invalidateRegisteredCount, "invalidateRegisteredCount");
function registerSiteMetricsRoutes(app2) {
  app2.get("/api/site-metrics", async (c) => {
    try {
      const metrics = await readSiteMetrics(c.env.DB);
      c.header("Cache-Control", "public, max-age=240");
      c.header("Vary", "Origin");
      return c.json({ success: true, ...metrics });
    } catch (e) {
      c.header("Cache-Control", "no-store");
      console.error("[site metrics read]", e);
      return c.json({ error: "\u7AD9\u70B9\u7EDF\u8BA1\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.post("/api/site-metrics/visit", async (c) => {
    c.header("Cache-Control", "no-store");
    const origin = c.req.header("Origin");
    if (isLocalMetricsOrigin(origin)) {
      try {
        return c.json({ success: true, ...await readSiteMetrics(c.env.DB) });
      } catch (e) {
        console.error("[site metrics read]", e);
        return c.json({ error: "\u7AD9\u70B9\u7EDF\u8BA1\u6682\u4E0D\u53EF\u7528" }, 503);
      }
    }
    if (!allowedOrigins.has(origin)) return c.json({ error: "\u4E0D\u652F\u6301\u7684\u8BBF\u95EE\u6765\u6E90" }, 403);
    const len = Number(c.req.header("Content-Length") || 0);
    if (len > 128) return c.json({ error: "\u8BF7\u6C42\u8FC7\u5927" }, 413);
    const raw2 = await c.req.text();
    if (raw2.length > 128) return c.json({ error: "\u8BF7\u6C42\u8FC7\u5927" }, 413);
    const ids = raw2.trim().split(/\r?\n/);
    const [id, visitorId = id] = ids;
    if (ids.length > 2 || !uuid3.test(id) || !uuid3.test(visitorId)) return c.json({ error: "\u65E0\u6548\u8BBF\u95EE\u6807\u8BC6" }, 400);
    try {
      return c.json({ success: true, ...await recordSiteVisit(c.env.DB, id, Date.now(), visitorId) });
    } catch (e) {
      console.error("[site metrics]", e);
      return c.json({ error: "\u7AD9\u70B9\u7EDF\u8BA1\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
}
__name(registerSiteMetricsRoutes, "registerSiteMetricsRoutes");

// src/anonymous-attempts.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// src/attempt-stats.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var validAttemptId = /* @__PURE__ */ __name((id) => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id), "validAttemptId");

// src/anonymous-attempts.js
var anonymousAnswerKey = /* @__PURE__ */ __name((value) => value === "\u5FD8\u8BB0\u4E86" ? "\u5FD8\u8BB0\u4E86" : typeof value === "string" && /^[A-Z]{1,26}$/.test(value) ? [...new Set(value)].sort().join("") : "Unknown", "anonymousAnswerKey");
function prepareAnonymousStats(db, results, enabled = true, epoch = null) {
  const ack = [], rows = [], seen = /* @__PURE__ */ new Set();
  for (const x of Array.isArray(results) ? results.slice(0, 100) : []) {
    if (!x || typeof x.questionId !== "string" || !x.questionId || x.questionId.length > 160 || x.questionId.startsWith("custom_") || x.questionId.startsWith("PRV-")) continue;
    if (!validAttemptId(x.attemptId) || typeof x.isCorrect !== "boolean") continue;
    if (seen.has(x.attemptId)) continue;
    seen.add(x.attemptId);
    ack.push(x.attemptId);
    if (enabled && epoch && x.statsEpoch === epoch) rows.push([x.attemptId, x.questionId, String(x.questionTitle || "").slice(0, 4e3), String(x.category || "").slice(0, 300), x.isCorrect ? 1 : 0, anonymousAnswerKey(x.userAnswer)]);
  }
  const statements = [];
  for (let i = 0; i < rows.length; i += 15) {
    const chunk = rows.slice(i, i + 15);
    statements.push(db.prepare("INSERT INTO AnonymousAttemptReceipts(attempt_id,question_id,question_title,category,is_correct,answer_key) VALUES " + chunk.map(() => "(?,?,?,?,?,?)").join(",") + " ON CONFLICT(attempt_id) DO NOTHING").bind(...chunk.flat()));
  }
  return { statements, ack };
}
__name(prepareAnonymousStats, "prepareAnonymousStats");

// src/progress-merge.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// ../hfut-quiz_cf/src/utils/hanziRevision.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var HANZI_ALIASES = Object.freeze({
  "CQL-HANZI-253": "CQL-HANZI-251",
  "CQL-HANZI-9": "CQL-HANZI-255",
  "CQL-HANZI-265": "CQL-HANZI-102",
  "CQL-HANZI-257": "CQL-HANZI-252",
  "CQL-HANZI-262": "CQL-HANZI-123",
  "CQL-HANZI-256": "CQL-HANZI-144",
  // Verified by 12/02 audit: historical merges predating the immediate old bank.
  "CQL-HANZI-62": "CQL-HANZI-99",
  "CQL-HANZI-91": "CQL-HANZI-97",
  "CQL-HANZI-103": "CQL-HANZI-254"
});
var canonicalHanziId = /* @__PURE__ */ __name((id) => typeof id === "string" && Object.hasOwn(HANZI_ALIASES, id) ? HANZI_ALIASES[id] : id, "canonicalHanziId");
var HANZI_CHANGES = Object.freeze([
  {
    "questionId": "CQL-HANZI-46",
    "question": "\u53E4\u4EE3\u6587\u732E\u7684\u8BB0\u8F7D\u548C\u5546\u4EE3\u7532\u9AA8\u6587\u7684\u5B57\u5F62\u53CD\u6620\u51FA\u7684\u4E8B\u5B9E\u8868\u660E\uFF0C\u65E9\u5728\uFF08\uFF09\u6211\u4EEC\u7684\u5148\u6C11\u5DF2\u62E5\u6709\u4E86\u521D\u6B65\u7684\u6587\u5B57\u4F53\u7CFB\u3002",
    "oldAnswer": "A\uFF08\u590F\u4EE3\u521D\u5E74\uFF09",
    "newAnswer": "B\uFF08\u5546\u4EE3\u521D\u5E74\uFF09",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-16",
    "question": "\u201C\u53CD\u8BAD\u201D\uFF0C\u662F\u6307\u4E00\u4E2A\u5B57\u5177\u6709\u76F8\u53CD\u76F8\u5BF9\u7684\u4E24\u4E2A\u4E49\u9879\u3002\u300A\u4E66\xB7\u6CF0\u8A93\u300B\uFF1A\u201C\u4E88\u6709\u4E71\u81E3\u5341\u4EBA\u3002\u201D\u8BE5\u53E5\u4E2D\u7684\u201C\u4E71\u201D\u7684\u610F\u601D\u662F",
    "oldAnswer": "A\uFF08\u52A8\u4E71\uFF09",
    "newAnswer": "D\uFF08\u6CBB\u7406\uFF09",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-99",
    "question": "\u201C\u6709\u9A6C\u80FD\u884C\u5343\u91CC,\u6709\u6C34\u80FD\u517B\u9C7C\u867E,\u6709\u4EBA\u4E0D\u662F\u4F60\u6211,\u6709\u571F\u80FD\u79CD\u5E84\u7A3C\u3002\u201D(\u5B57\u8C1C,\u6253\u4E00\u6C49\u5B57)\u8BF7\u95EE\u5728\u8BE5\u6BB5\u6587\u5B57\u4E2D,\u6240\u8FD0\u7528\u7684\u6700\u5178\u578B\u7684\u4E00\u79CD\u5F62\u8C8C\u4FEE\u8F9E\u65B9\u6CD5\u662F\n\u8FD9\u6BB5\u6587\u5B57\u6240\u7528\u7684\u4FEE\u8F9E\u65B9\u6CD5\u4E3B\u8981\u662F",
    "oldAnswer": "A\uFF08\u5408\u5F62\uFF09",
    "newAnswer": "B\uFF08\u589E\u7B14\uFF09",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-252",
    "question": "\u4E16\u754C\u4E0A\u6700\u53E4\u8001\u7684\u56DB\u5927\u81EA\u6E90\u6587\u5B57\u4E2D\uFF0C\u552F\u4E00\u6CBF\u7528\u81F3\u4ECA\u7684\u6587\u5B57\u662F",
    "oldAnswer": "C\uFF08\u7532\u9AA8\u6587\uFF09",
    "newAnswer": "C\uFF08\u6C49\u5B57\uFF09",
    "optionChanged": true,
    "answerChanged": true,
    "primary": false,
    "legacyQuestionId": "CQL-HANZI-257"
  },
  {
    "questionId": "CQL-HANZI-142",
    "question": "\u6C49\u5B57\u7684\u4F5C\u7528\u4E3B\u8981\u6709",
    "oldAnswer": "ABE\uFF08\u8BB0\u5F55\u8BED\u8A00\uFF0C\u4F7F\u6211\u4EEC\u7684\u8BED\u8A00\u5177\u6709\u4E86\u8D85\u8D8A\u65F6\u7A7A\u7684\u4F5C\u7528\uFF1B\u4F7F\u6211\u4EEC\u601D\u7EF4\u66F4\u52A0\u53D1\u8FBE\uFF0C\u53D8\u5F97\u66F4\u52A0\u806A\u660E\uFF1B\u5229\u4E8E\u7EF4\u62A4\u6211\u4EEC\u56FD\u5BB6\u7684\u7EDF\u4E00\uFF09",
    "newAnswer": "ABCDE\uFF08\u8BB0\u5F55\u8BED\u8A00\uFF0C\u4F7F\u6211\u4EEC\u7684\u8BED\u8A00\u5177\u6709\u4E86\u8D85\u8D8A\u65F6\u7A7A\u7684\u4F5C\u7528\uFF1B\u4F7F\u6211\u4EEC\u601D\u7EF4\u66F4\u52A0\u53D1\u8FBE\uFF0C\u53D8\u5F97\u66F4\u52A0\u806A\u660E\uFF1B\u4F7F\u6211\u4EEC\u80FD\u591F\u4ECE\u5BB9\u5730\u5BA1\u89C6\u548C\u6574\u7406\u8BED\u8A00\u7684\u89C4\u5219\uFF0C\u4F7F\u6C49\u8BED\u8A00\u66F4\u52A0\u5B8C\u5584\uFF1B\u4E3A\u6211\u56FD\u79D1\u5B66\u6587\u5316\u7684\u5EFA\u7ACB\u548C\u53D1\u5C55\u51C6\u5907\u4E86\u5FC5\u8981\u6761\u4EF6\uFF1B\u6709\u5229\u4E8E\u7EF4\u62A4\u6211\u4EEC\u56FD\u5BB6\u7684\u7EDF\u4E00\uFF09",
    "optionChanged": true,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-140",
    "question": "\u4E0B\u5217\u5404\u9879\u5BF9\u5E94\u6B63\u786E\u7684\u6709",
    "oldAnswer": "ACDE\uFF08\u65E5\u3001\u6708\u3001\u6C34\u3001\u706B \u8C61\u5F62\uFF1B\u6B66\u3001\u4FE1\u3001\u4ECE\u3001\u6797 \u4F1A\u610F\uFF1B\u6C5F\u3001\u6CB3\u3001\u56FA\u3001\u9600 \u5F62\u58F0\uFF1B\u5317\u3001\u4EE4\u3001\u8003\u3001\u8001 \u5047\u501F\uFF09",
    "newAnswer": "ACD\uFF08\u65E5\u3001\u6708\u3001\u6C34\u3001\u706B\xA0 \xA0 \u8C61\u5F62\uFF1B\u6B66\u3001\u4FE1\u3001\u4ECE\u3001\u6797\xA0 \xA0 \u4F1A\u610F\uFF1B\u6C5F\u3001\u6CB3\u3001\u56FA\u3001\u9600\xA0 \xA0 \u5F62\u58F0\uFF09",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-144",
    "question": "\u8054\u8FB9\u7684\u4F5C\u7528\u4E3B\u8981\u6709",
    "oldAnswer": "ABDE\uFF08\u5177\u6709\u4EE5\u5F62\u793A\u610F\u529F\u80FD\uFF1B\u5177\u6709\u60C5\u666F\u518D\u73B0\u529F\u80FD\uFF1B\u80FD\u6FC0\u53D1\u8054\u60F3\uFF0C\u6709\u5229\u4E8E\u4F5C\u54C1\u7684\u6709\u6548\u4F20\u64AD\uFF1B\u6709\u5229\u4E8E\u5F3A\u5316\u8BC9\u6C42\uFF0C\u8425\u9020\u6C1B\u56F4\uFF09",
    "newAnswer": "ABCDE\uFF08\u8054\u8FB9\u5177\u6709\u4EE5\u5F62\u793A\u610F\u7684\u4F5C\u7528\uFF1B\u8054\u8FB9\u5177\u6709\u60C5\u666F\u518D\u73B0\u7684\u529F\u80FD\uFF1B\u8054\u8FB9\u80FD\u6FC0\u53D1\u4EBA\u4EEC\u7684\u8054\u60F3\uFF0C\uFF1B\u6709\u5229\u4E8E\u8425\u9020\u6C1B\u56F4\uFF1B\u6709\u5229\u4E8E\u5F3A\u5316\u8BC9\u6C42\uFF09",
    "optionChanged": true,
    "answerChanged": true,
    "primary": false,
    "legacyQuestionId": "CQL-HANZI-256"
  },
  {
    "questionId": "CQL-HANZI-212",
    "question": "\u6C49\u5B57\u4E2D\u7684\u8C61\u601D\u7EF4\u5C31\u662F\u5F62\u8C61\u601D\u7EF4\u3002",
    "oldAnswer": "\u9519\u8BEF",
    "newAnswer": "\u6B63\u786E",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  }
]);
var HANZI_CHANGE_BY_ID = Object.freeze(Object.fromEntries(HANZI_CHANGES.map((x) => [x.questionId, x])));
var HANZI_REVISION_AT = Date.parse("2026-12-04T16:36:00+08:00");
function migrateHanziHistoryEntry(h) {
  if (!h?.questionId) return h;
  const id = canonicalHanziId(h.questionId);
  return { ...h, questionId: id, ...id !== h.questionId ? { hanziLegacyQuestionId: h.hanziLegacyQuestionId || h.questionId } : {} };
}
__name(migrateHanziHistoryEntry, "migrateHanziHistoryEntry");

// src/progress-merge.js
var FIELDS = ["brushedIds", "memorizedIds", "masteredIds", "wrongIds", "favoriteIds"];
var isOfficial = /* @__PURE__ */ __name((id) => typeof id === "string" && id.length > 0 && id.length <= 160 && !id.startsWith("custom_"), "isOfficial");
var historyKey = /* @__PURE__ */ __name((h) => JSON.stringify([String(h?.id ?? ""), String(canonicalHanziId(h?.questionId) ?? ""), String(h?.timestamp ?? "")]), "historyKey");
var validHistory = /* @__PURE__ */ __name((h) => h && isOfficial(h.questionId) && typeof h.timestamp === "string" && Number.isFinite(Date.parse(h.timestamp)), "validHistory");
var isPrivateQuestionId = /* @__PURE__ */ __name((id) => typeof id === "string" && id.startsWith("PRV-"), "isPrivateQuestionId");
var privateBankIdFromQuestionId = /* @__PURE__ */ __name((id) => typeof id === "string" ? id.match(/^PRV-([a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)-Q[1-9][0-9]*$/)?.[1] || null : null, "privateBankIdFromQuestionId");
var sanitizeHistoryEntry = /* @__PURE__ */ __name((raw2) => {
  const h = migrateHanziHistoryEntry(raw2);
  if (!isPrivateQuestionId(h?.questionId)) return h;
  const safe = {};
  for (const key of ["id", "questionId", "timestamp", "action", "isCorrect", "source", "objectiveCorrect"]) if (h[key] !== void 0) safe[key] = h[key];
  if (typeof h.countMastered === "boolean") safe.countMastered = h.countMastered;
  const answerRevisionVersion = Number(h.answerRevisionVersion);
  if (Number.isSafeInteger(answerRevisionVersion) && answerRevisionVersion > 0) safe.answerRevisionVersion = answerRevisionVersion;
  return safe;
}, "sanitizeHistoryEntry");
function normalizeProgress(input = {}, limit = Infinity) {
  input = input || {};
  const out = {};
  for (const k of FIELDS) out[k] = [...new Set(Array.from(Array.isArray(input[k]) || input[k] instanceof Set ? input[k] : []).filter(isOfficial).map(canonicalHanziId))].sort();
  const map = /* @__PURE__ */ new Map();
  for (const raw2 of Array.isArray(input.history) ? input.history : []) {
    const h = sanitizeHistoryEntry(raw2);
    if (!validHistory(h)) continue;
    const key = historyKey(h), previous = map.get(key);
    if (!previous) {
      map.set(key, h);
      continue;
    }
    const previousRevision = Number(previous.answerRevisionVersion) || 0;
    const nextRevision = Number(h.answerRevisionVersion) || 0;
    let selected = !previous.hanziLegacyQuestionId && h.hanziLegacyQuestionId ? h : previous;
    const revision = Math.max(previousRevision, nextRevision);
    if (revision > 0 && Number(selected.answerRevisionVersion) !== revision) selected = { ...selected, answerRevisionVersion: revision };
    const countMastered = previous.countMastered === false || h.countMastered === false ? false : previous.countMastered === true || h.countMastered === true ? true : void 0;
    if (typeof countMastered === "boolean" && selected.countMastered !== countMastered) selected = { ...selected, countMastered };
    map.set(key, selected);
  }
  out.history = [...map.values()].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp) || historyKey(a).localeCompare(historyKey(b))).slice(0, limit);
  return out;
}
__name(normalizeProgress, "normalizeProgress");
function canonicalOp(o) {
  if (FIELDS.includes(o.field)) {
    const key = canonicalHanziId(o.key);
    return { ...o, key, value: o.value === null ? null : key };
  }
  if (o.field === "history") {
    if (o.value !== null) {
      const value = sanitizeHistoryEntry(o.value);
      return { ...o, value, key: historyKey(value) };
    }
    try {
      const [id, questionId, timestamp] = JSON.parse(o.key);
      return { ...o, key: historyKey({ id, questionId, timestamp }) };
    } catch {
      return o;
    }
  }
  return o;
}
__name(canonicalOp, "canonicalOp");
function applyOps(input, ops, limit = Infinity) {
  const out = normalizeProgress(input);
  const maps = Object.fromEntries([...FIELDS, "history"].map((k) => [k, new Map(out[k].map((v) => [k === "history" ? historyKey(v) : v, v]))]));
  for (const raw2 of ops) {
    const o = canonicalOp(raw2);
    const m = maps[o.field];
    if (!m) continue;
    if (o.value === null) m.delete(o.key);
    else m.set(o.key, o.value);
  }
  for (const k of [...FIELDS, "history"]) out[k] = [...maps[k].values()];
  return normalizeProgress(out, limit);
}
__name(applyOps, "applyOps");
function mergeLegacy(a, b, limit = 500) {
  const x = normalizeProgress(a), y = normalizeProgress(b);
  return normalizeProgress(Object.fromEntries([...FIELDS, "history"].map((k) => [k, [...x[k], ...y[k]]])), limit);
}
__name(mergeLegacy, "mergeLegacy");
var COLS = ["brushed_ids", "memorized_ids", "mastered_ids", "wrong_ids", "favorite_ids", "history"];
var parse = /* @__PURE__ */ __name((x) => {
  try {
    return JSON.parse(x || "[]");
  } catch {
    return [];
  }
}, "parse");
var rowProgress = /* @__PURE__ */ __name((row) => normalizeProgress(Object.fromEntries([...FIELDS, "history"].map((k, i) => [k, parse(row?.[COLS[i]])])), 500), "rowProgress");
var containsPrivateProgress = /* @__PURE__ */ __name((value) => {
  const p = normalizeProgress(value || {});
  return FIELDS.some((field) => p[field].some((id) => isPrivateQuestionId(id))) || p.history.some((item) => isPrivateQuestionId(item.questionId));
}, "containsPrivateProgress");
var filterPrivateProgress = /* @__PURE__ */ __name((value, allowed) => {
  const p = normalizeProgress(value || {});
  for (const field of FIELDS) p[field] = p[field].filter((id) => {
    if (!isPrivateQuestionId(id)) return true;
    const bankId = privateBankIdFromQuestionId(id);
    return !!bankId && allowed.has(bankId);
  });
  p.history = p.history.filter((item) => {
    if (!isPrivateQuestionId(item.questionId)) return true;
    const bankId = privateBankIdFromQuestionId(item.questionId);
    return !!bankId && allowed.has(bankId);
  });
  return normalizeProgress(p);
}, "filterPrivateProgress");
var filterPrivateOps = /* @__PURE__ */ __name((ops, allowed) => (ops || []).filter((o) => {
  let questionId = o.field === "history" ? o.value === null ? (() => {
    try {
      return JSON.parse(o.key)?.[1] || "";
    } catch {
      return "";
    }
  })() : o.value?.questionId : o.key;
  if (!isPrivateQuestionId(questionId)) return true;
  const bankId = privateBankIdFromQuestionId(questionId);
  return !!bankId && allowed.has(bankId);
}), "filterPrivateOps");
function validateOps(ops) {
  if (!Array.isArray(ops) || ops.length > 15e3) throw Error("\u65E0\u6548\u8FDB\u5EA6\u589E\u91CF");
  const ids = /* @__PURE__ */ new Set();
  return ops.map((o) => {
    if (!o || typeof o.id !== "string" || !/^[a-f0-9-]{36}$/i.test(o.id) || ids.has(o.id) || typeof o.key !== "string" || o.key.length > 500 || ![...FIELDS, "history"].includes(o.field)) throw Error("\u65E0\u6548\u8FDB\u5EA6\u4E8B\u4EF6");
    ids.add(o.id);
    if (o.field === "history") {
      if (o.value !== null && (!validHistory(o.value) || historyKey(o.value) !== o.key && JSON.stringify([String(o.value.id ?? ""), String(o.value.questionId ?? ""), String(o.value.timestamp ?? "")]) !== o.key || JSON.stringify(o.value).length > 16e3)) throw Error("\u65E0\u6548\u5386\u53F2\u8BB0\u5F55");
    } else if (!isOfficial(o.key) || o.value !== null && o.value !== o.key) throw Error("\u65E0\u6548\u9898\u76EE\u72B6\u6001");
    return { id: o.id, field: o.field, key: o.key, value: o.value };
  });
}
__name(validateOps, "validateOps");
var collectPrivateBankIds = /* @__PURE__ */ __name((rawBefore, ops, legacy) => {
  const bankIds = /* @__PURE__ */ new Set();
  const addId = /* @__PURE__ */ __name((id) => {
    const bankId = privateBankIdFromQuestionId(id);
    if (bankId) bankIds.add(bankId);
  }, "addId");
  for (const snapshot of [rawBefore, legacy]) {
    if (!snapshot) continue;
    const p = normalizeProgress(snapshot);
    for (const field of FIELDS) for (const id of p[field]) addId(id);
    for (const item of p.history) addId(item.questionId);
  }
  for (const o of ops || []) {
    const id = o?.field === "history" ? o.value === null ? (() => {
      try {
        return JSON.parse(o.key)?.[1] || "";
      } catch {
        return "";
      }
    })() : o.value?.questionId : o?.key;
    addId(id);
  }
  return bankIds;
}, "collectPrivateBankIds");
async function mergeUserProgress(db, uid, { ops = null, legacy = null } = {}) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await db.prepare("SELECT * FROM UserProgress WHERE user_id=?").bind(uid).first();
    const rawBefore = rowProgress(row);
    let before = rawBefore, acceptedOps = ops, acceptedLegacy = legacy;
    if (containsPrivateProgress(rawBefore) || ops?.some((o) => isPrivateQuestionId(o.field === "history" ? o.value === null ? (() => {
      try {
        return JSON.parse(o.key)?.[1] || "";
      } catch {
        return "";
      }
    })() : o.value?.questionId : o.key)) || containsPrivateProgress(legacy)) {
      const idList = [...collectPrivateBankIds(rawBefore, ops, legacy)];
      const existingBanks = /* @__PURE__ */ new Set();
      const allowed = /* @__PURE__ */ new Set();
      for (let i = 0; i < idList.length; i += 45) {
        const chunk = idList.slice(i, i + 45);
        const placeholders = chunk.map(() => "?").join(",");
        const bankRows = await db.prepare(
          `SELECT b.bank_id,CASE WHEN b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL) THEN 1 ELSE 0 END AS can_sync FROM PrivateBanks b WHERE b.is_active=1 AND b.bank_id IN (${placeholders})`
        ).bind(uid, uid, ...chunk).all();
        for (const item of bankRows.results || []) {
          const bankId = String(item.bank_id);
          existingBanks.add(bankId);
          if (Number(item.can_sync) === 1) allowed.add(bankId);
        }
      }
      before = filterPrivateProgress(rawBefore, existingBanks);
      if (ops) acceptedOps = filterPrivateOps(ops, allowed);
      if (legacy) acceptedLegacy = filterPrivateProgress(legacy, allowed);
    }
    const storedProgress = row ? Object.fromEntries([...FIELDS, "history"].map((field, i) => [field, parse(row[COLS[i]])])) : null;
    const needsSanitize = !!row && JSON.stringify(storedProgress) !== JSON.stringify(before);
    if (!acceptedOps?.length && !acceptedLegacy && !needsSanitize) return before;
    const after = acceptedOps ? applyOps(before, acceptedOps, 500) : acceptedLegacy ? mergeLegacy(before, acceptedLegacy, 500) : before;
    if (row && !needsSanitize && JSON.stringify(before) === JSON.stringify(after)) return after;
    const ts = new Date(Math.max(Date.now(), (Date.parse(row?.updated_at) || 0) + 1)).toISOString();
    const values = [...FIELDS, "history"].map((k) => JSON.stringify(after[k]));
    const result = row ? await db.prepare("UPDATE UserProgress SET brushed_ids=?,memorized_ids=?,mastered_ids=?,wrong_ids=?,favorite_ids=?,history=?,updated_at=? WHERE user_id=? AND updated_at IS ?").bind(...values, ts, uid, row.updated_at).run() : await db.prepare("INSERT INTO UserProgress(user_id,brushed_ids,memorized_ids,mastered_ids,wrong_ids,favorite_ids,history,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO NOTHING").bind(uid, ...values, ts).run();
    if (result.meta?.changes === 1) return after;
  }
  throw Error("\u8FDB\u5EA6\u6B63\u5728\u5E76\u53D1\u66F4\u65B0\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
}
__name(mergeUserProgress, "mergeUserProgress");

// node_modules/hono/dist/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/context.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/request.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/http-exception.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var HTTPException = class extends Error {
  static {
    __name(this, "HTTPException");
  }
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res) return new Response(this.res.body, {
      status: this.status,
      headers: this.res.headers
    });
    return new Response(this.message, { status: this.status });
  }
};

// node_modules/hono/dist/request/constants.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/hono/dist/utils/body.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/buffer.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/crypto.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// node_modules/hono/dist/utils/url.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath2) => {
  const { groups, path } = extractGroupsFromPath(routePath2);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^(?:${match2[2]})(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^(?:${match2[2]})$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url2 = request.url;
  const start = url2.charCodeAt(0) === 47 ? 0 : url2.indexOf("/", url2.indexOf(":") + 4);
  let i = start;
  for (; i < url2.length; i++) {
    const charCode = url2.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url2.indexOf("?", i);
      const hashIndex = url2.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url2.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url2.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url2, key, multiple) => {
  const hashIndex = url2.indexOf("#", 8);
  if (hashIndex !== -1) url2 = url2.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url2.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url2.startsWith(key, keyIndex2 + 1)) keyIndex2 = url2.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url2.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url2.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url2.indexOf("&", valueIndex);
          return _decodeURI(url2.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url2.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url2);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url2);
  let keyIndex = url2.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url2.indexOf("&", keyIndex + 1);
    let valueIndex = url2.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url2.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url2.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url2, key) => {
  return _getQueryParam(url2, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body2) => {
      if (anyCachedKey === "json") body2 = JSON.stringify(body2);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body2, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text2) => JSON.parse(text2));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/hono/dist/utils/html.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body2, init) => new Response(body2, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = /* @__PURE__ */ __name((...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  }, "render");
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = /* @__PURE__ */ __name((layout) => this.#layout = layout, "setLayout");
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = /* @__PURE__ */ __name(() => this.#layout, "getLayout");
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = /* @__PURE__ */ __name((renderer) => {
    this.#renderer = renderer;
  }, "setRenderer");
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = /* @__PURE__ */ __name((name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  }, "header");
  status = /* @__PURE__ */ __name((status) => {
    this.#status = status;
  }, "status");
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = /* @__PURE__ */ __name((key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  }, "set");
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = /* @__PURE__ */ __name((key) => {
    return this.#var ? this.#var.get(key) : void 0;
  }, "get");
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = /* @__PURE__ */ __name((...args) => this.#newResponse(...args), "newResponse");
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = /* @__PURE__ */ __name((data, arg, headers) => this.#newResponse(data, arg, headers), "body");
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = /* @__PURE__ */ __name((text2, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text2) : this.#newResponse(text2, arg, setDefaultContentType(TEXT_PLAIN, headers));
  }, "text");
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = /* @__PURE__ */ __name((object2, arg, headers) => {
    return this.#newResponse(JSON.stringify(object2), arg, setDefaultContentType("application/json", headers));
  }, "json");
  html = /* @__PURE__ */ __name((html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  }, "html");
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = /* @__PURE__ */ __name((location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  }, "redirect");
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name(() => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  }, "notFound");
};

// node_modules/hono/dist/hono.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/hono-base.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/compose.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/helper/route/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var matchedRoutes = /* @__PURE__ */ __name((c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), "matchedRoutes");
var routePath = /* @__PURE__ */ __name((c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "", "routePath");

// node_modules/hono/dist/router.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};

// node_modules/hono/dist/utils/constants.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/utils/mount.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var countTrailingSlashes = /* @__PURE__ */ __name((path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47) index--;
  return path.length - index;
}, "countTrailingSlashes");
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (!/[:*]/.test(pathPrefix)) return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?")) throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath2}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name)) throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath2}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (/[^/]\*$/.test(routePath2)) throw new Error(`mount(): Wildcard must follow "/" in "${routePath2}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath2);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1) throw new HTTPException(400, { message: "Invalid mounted path" });
  const url2 = new URL(rawUrl);
  url2.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {
    }
    if (decoded === void 0) {
      if (tryDecode(url2.pathname, (value) => decodeURI(value.replace(/%25/g, "%2525"))) !== path) throw new HTTPException(400, { message: "Invalid mounted path" });
    }
  }
  return new Request(url2, c.req.raw);
}, "createMountedRequest");

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  * @throws {Error} If automatic request rewriting encounters duplicate path parameter names or an optional regular expression parameter.
  * @throws {HTTPException} With status 400 if automatic request rewriting cannot safely preserve the routed path.
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    }, "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env2, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env2, "GET")))();
    const path = this.getPath(request, { env: env2 });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env: env2,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = /* @__PURE__ */ __name(() => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  }, "fire");
};

// node_modules/hono/dist/router/reg-exp-router/router.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/router/utils.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }), "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/hono/dist/router/reg-exp-router/trie.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own2 = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own2[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own2).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own2[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own2[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// node_modules/hono/dist/router/smart-router/router.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/router/trie-router/node.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    const methodMap = createNullObject();
    methodMap[method] = {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    };
    curNode.#methods.push(methodMap);
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/hono/dist/router/trie-router/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// node_modules/hono/dist/middleware/cors/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var cors = /* @__PURE__ */ __name((options) => {
  const opts = {
    origin: "*",
    allowMethods: [
      "GET",
      "HEAD",
      "PUT",
      "POST",
      "DELETE",
      "PATCH",
      "QUERY"
    ],
    allowHeaders: [],
    exposeHeaders: [],
    ...options
  };
  const exposeHeadersStr = opts.exposeHeaders?.length ? opts.exposeHeaders.join(",") : void 0;
  const allowHeadersStr = opts.allowHeaders?.length ? opts.allowHeaders.join(",") : void 0;
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") return () => optsOrigin;
      else return (origin) => optsOrigin === origin ? origin : null;
    } else if (typeof optsOrigin === "function") return optsOrigin;
    else return (origin) => optsOrigin.includes(origin) ? origin : null;
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") return async (origin, c) => (await optsAllowMethods(origin, c)).join(",");
    else if (Array.isArray(optsAllowMethods)) {
      const methodsStr = optsAllowMethods.join(",");
      return () => methodsStr;
    } else return () => "";
  })(opts.allowMethods);
  return /* @__PURE__ */ __name(async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    __name(set, "set");
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) set("Access-Control-Allow-Origin", allowOrigin);
    if (opts.credentials) set("Access-Control-Allow-Credentials", "true");
    if (exposeHeadersStr) set("Access-Control-Expose-Headers", exposeHeadersStr);
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") c.res.headers.append("Vary", "Origin");
      if (opts.maxAge != null) set("Access-Control-Max-Age", opts.maxAge.toString());
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods) set("Access-Control-Allow-Methods", allowMethods);
      let headersStr = allowHeadersStr;
      if (!headersStr) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) headersStr = requestHeaders.split(",").map((h) => h.trim()).join(",");
      }
      if (headersStr) {
        set("Access-Control-Allow-Headers", headersStr);
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") c.header("Vary", "Origin", { append: true });
  }, "cors");
}, "cors");

// src/preview-origin.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
function isQbankPrPreviewOrigin(origin) {
  return typeof origin === "string" && /^https:\/\/pr-[1-9]\d*\.question-bank-456\.pages\.dev$/.test(origin);
}
__name(isQbankPrPreviewOrigin, "isQbankPrPreviewOrigin");

// node_modules/hono/dist/middleware/jwt/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/jwt/jwa.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var AlgorithmTypes = /* @__PURE__ */ (function(AlgorithmTypes2) {
  AlgorithmTypes2["HS256"] = "HS256";
  AlgorithmTypes2["HS384"] = "HS384";
  AlgorithmTypes2["HS512"] = "HS512";
  AlgorithmTypes2["RS256"] = "RS256";
  AlgorithmTypes2["RS384"] = "RS384";
  AlgorithmTypes2["RS512"] = "RS512";
  AlgorithmTypes2["PS256"] = "PS256";
  AlgorithmTypes2["PS384"] = "PS384";
  AlgorithmTypes2["PS512"] = "PS512";
  AlgorithmTypes2["ES256"] = "ES256";
  AlgorithmTypes2["ES384"] = "ES384";
  AlgorithmTypes2["ES512"] = "ES512";
  AlgorithmTypes2["EdDSA"] = "EdDSA";
  return AlgorithmTypes2;
})({});

// node_modules/hono/dist/middleware/jwt/jwt.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/helper/cookie/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/cookie.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/jwt/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/jwt/jwt.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/utils/encode.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var decodeBase64Url = /* @__PURE__ */ __name((str) => {
  return decodeBase64(str.replace(/_|-/g, (m) => ({
    _: "/",
    "-": "+"
  })[m] ?? m));
}, "decodeBase64Url");
var encodeBase64Url = /* @__PURE__ */ __name((buf) => encodeBase64(buf).replace(/\/|\+/g, (m) => ({
  "/": "_",
  "+": "-"
})[m] ?? m), "encodeBase64Url");
var encodeBase64 = /* @__PURE__ */ __name((buf) => {
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0, len = bytes.length; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}, "encodeBase64");
var decodeBase64 = /* @__PURE__ */ __name((str) => {
  const binary = atob(str);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  const half = binary.length / 2;
  for (let i = 0, j = binary.length - 1; i <= half; i++, j--) {
    bytes[i] = binary.charCodeAt(i);
    bytes[j] = binary.charCodeAt(j);
  }
  return bytes;
}, "decodeBase64");

// node_modules/hono/dist/utils/jwt/types.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var JwtAlgorithmNotImplemented = class extends Error {
  static {
    __name(this, "JwtAlgorithmNotImplemented");
  }
  constructor(alg) {
    super(`${alg} is not an implemented algorithm`);
    this.name = "JwtAlgorithmNotImplemented";
  }
};
var JwtAlgorithmRequired = class extends Error {
  static {
    __name(this, "JwtAlgorithmRequired");
  }
  constructor() {
    super('JWT verification requires "alg" option to be specified');
    this.name = "JwtAlgorithmRequired";
  }
};
var JwtAlgorithmMismatch = class extends Error {
  static {
    __name(this, "JwtAlgorithmMismatch");
  }
  constructor(expected, actual) {
    super(`JWT algorithm mismatch: expected "${expected}", got "${actual}"`);
    this.name = "JwtAlgorithmMismatch";
  }
};
var JwtTokenInvalid = class extends Error {
  static {
    __name(this, "JwtTokenInvalid");
  }
  constructor(token) {
    super(`invalid JWT token: ${token}`);
    this.name = "JwtTokenInvalid";
  }
};
var JwtTokenNotBefore = class extends Error {
  static {
    __name(this, "JwtTokenNotBefore");
  }
  constructor(token) {
    super(`token (${token}) is being used before it's valid`);
    this.name = "JwtTokenNotBefore";
  }
};
var JwtTokenExpired = class extends Error {
  static {
    __name(this, "JwtTokenExpired");
  }
  constructor(token) {
    super(`token (${token}) expired`);
    this.name = "JwtTokenExpired";
  }
};
var JwtTokenIssuedAt = class extends Error {
  static {
    __name(this, "JwtTokenIssuedAt");
  }
  constructor(currentTimestamp, iat) {
    super(`Invalid "iat" claim, must be a valid number lower than "${currentTimestamp}" (iat: "${iat}")`);
    this.name = "JwtTokenIssuedAt";
  }
};
var JwtTokenIssuer = class extends Error {
  static {
    __name(this, "JwtTokenIssuer");
  }
  constructor(expected, iss) {
    super(`expected issuer "${expected}", got ${iss ? `"${iss}"` : "none"} `);
    this.name = "JwtTokenIssuer";
  }
};
var JwtHeaderInvalid = class extends Error {
  static {
    __name(this, "JwtHeaderInvalid");
  }
  constructor(header2) {
    super(`jwt header is invalid: ${JSON.stringify(header2)}`);
    this.name = "JwtHeaderInvalid";
  }
};
var JwtHeaderRequiresKid = class extends Error {
  static {
    __name(this, "JwtHeaderRequiresKid");
  }
  constructor(header2) {
    super(`required "kid" in jwt header: ${JSON.stringify(header2)}`);
    this.name = "JwtHeaderRequiresKid";
  }
};
var JwtSymmetricAlgorithmNotAllowed = class extends Error {
  static {
    __name(this, "JwtSymmetricAlgorithmNotAllowed");
  }
  constructor(alg) {
    super(`symmetric algorithm "${alg}" is not allowed for JWK verification`);
    this.name = "JwtSymmetricAlgorithmNotAllowed";
  }
};
var JwtAlgorithmNotAllowed = class extends Error {
  static {
    __name(this, "JwtAlgorithmNotAllowed");
  }
  constructor(alg, allowedAlgorithms) {
    super(`algorithm "${alg}" is not in the allowed list: [${allowedAlgorithms.join(", ")}]`);
    this.name = "JwtAlgorithmNotAllowed";
  }
};
var JwtTokenSignatureMismatched = class extends Error {
  static {
    __name(this, "JwtTokenSignatureMismatched");
  }
  constructor(token) {
    super(`token(${token}) signature mismatched`);
    this.name = "JwtTokenSignatureMismatched";
  }
};
var JwtPayloadRequiresAud = class extends Error {
  static {
    __name(this, "JwtPayloadRequiresAud");
  }
  constructor(payload) {
    super(`required "aud" in jwt payload: ${JSON.stringify(payload)}`);
    this.name = "JwtPayloadRequiresAud";
  }
};
var JwtTokenAudience = class extends Error {
  static {
    __name(this, "JwtTokenAudience");
  }
  constructor(expected, aud) {
    super(`expected audience "${Array.isArray(expected) ? expected.join(", ") : expected}", got "${aud}"`);
    this.name = "JwtTokenAudience";
  }
};

// node_modules/hono/dist/utils/jwt/utf8.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var utf8Encoder = new TextEncoder();
var utf8Decoder = new TextDecoder();

// node_modules/hono/dist/utils/jwt/jws.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/hono/dist/helper/adapter/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var knownUserAgents = {
  deno: "Deno",
  bun: "Bun",
  workerd: "Cloudflare-Workers",
  node: "Node.js"
};
var getRuntimeKey = /* @__PURE__ */ __name(() => {
  const global = globalThis;
  if (typeof navigator !== "undefined" && true) {
    for (const [runtimeKey, userAgent] of Object.entries(knownUserAgents)) if (checkUserAgentEquals(userAgent)) return runtimeKey;
  }
  if (typeof global?.EdgeRuntime === "string") return "edge-light";
  if (global?.fastly !== void 0) return "fastly";
  if (global?.process?.release?.name === "node") return "node";
  return "other";
}, "getRuntimeKey");
var checkUserAgentEquals = /* @__PURE__ */ __name((platform2) => {
  return "Cloudflare-Workers".startsWith(platform2);
}, "checkUserAgentEquals");

// node_modules/hono/dist/utils/jwt/jws.js
async function signing(privateKey, alg, data) {
  const algorithm = getKeyAlgorithm(alg);
  const cryptoKey = await importPrivateKey(privateKey, algorithm);
  return await crypto.subtle.sign(algorithm, cryptoKey, data);
}
__name(signing, "signing");
async function verifying(publicKey, alg, signature, data) {
  const algorithm = getKeyAlgorithm(alg);
  const cryptoKey = await importPublicKey(publicKey, algorithm);
  return await crypto.subtle.verify(algorithm, cryptoKey, signature, data);
}
__name(verifying, "verifying");
function pemToBinary(pem) {
  return decodeBase64(pem.replace(/-+(BEGIN|END).*?-+/g, "").replace(/\s/g, ""));
}
__name(pemToBinary, "pemToBinary");
async function importPrivateKey(key, alg) {
  if (!crypto.subtle || !crypto.subtle.importKey) throw new Error("`crypto.subtle.importKey` is undefined. JWT auth middleware requires it.");
  if (isCryptoKey(key)) {
    if (key.type !== "private" && key.type !== "secret") throw new Error(`unexpected key type: CryptoKey.type is ${key.type}, expected private or secret`);
    return key;
  }
  const usages = ["sign"];
  if (typeof key === "object") return await crypto.subtle.importKey("jwk", key, alg, false, usages);
  if (key.includes("PRIVATE")) return await crypto.subtle.importKey("pkcs8", pemToBinary(key), alg, false, usages);
  return await crypto.subtle.importKey("raw", utf8Encoder.encode(key), alg, false, usages);
}
__name(importPrivateKey, "importPrivateKey");
async function importPublicKey(key, alg) {
  if (!crypto.subtle || !crypto.subtle.importKey) throw new Error("`crypto.subtle.importKey` is undefined. JWT auth middleware requires it.");
  if (isCryptoKey(key)) {
    if (key.type === "public" || key.type === "secret") return key;
    key = await exportPublicJwkFrom(key);
  }
  if (typeof key === "string" && key.includes("PRIVATE")) key = await exportPublicJwkFrom(await crypto.subtle.importKey("pkcs8", pemToBinary(key), alg, true, ["sign"]));
  const usages = ["verify"];
  if (typeof key === "object") return await crypto.subtle.importKey("jwk", key, alg, false, usages);
  if (key.includes("PUBLIC")) return await crypto.subtle.importKey("spki", pemToBinary(key), alg, false, usages);
  return await crypto.subtle.importKey("raw", utf8Encoder.encode(key), alg, false, usages);
}
__name(importPublicKey, "importPublicKey");
async function exportPublicJwkFrom(privateKey) {
  if (privateKey.type !== "private") throw new Error(`unexpected key type: ${privateKey.type}`);
  if (!privateKey.extractable) throw new Error("unexpected private key is unextractable");
  const jwk = await crypto.subtle.exportKey("jwk", privateKey);
  const { kty } = jwk;
  const { alg, e, n } = jwk;
  const { crv, x, y } = jwk;
  return {
    kty,
    alg,
    e,
    n,
    crv,
    x,
    y,
    key_ops: ["verify"]
  };
}
__name(exportPublicJwkFrom, "exportPublicJwkFrom");
function getKeyAlgorithm(name) {
  switch (name) {
    case "HS256":
      return {
        name: "HMAC",
        hash: { name: "SHA-256" }
      };
    case "HS384":
      return {
        name: "HMAC",
        hash: { name: "SHA-384" }
      };
    case "HS512":
      return {
        name: "HMAC",
        hash: { name: "SHA-512" }
      };
    case "RS256":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-256" }
      };
    case "RS384":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-384" }
      };
    case "RS512":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-512" }
      };
    case "PS256":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-256" },
        saltLength: 32
      };
    case "PS384":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-384" },
        saltLength: 48
      };
    case "PS512":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-512" },
        saltLength: 64
      };
    case "ES256":
      return {
        name: "ECDSA",
        hash: { name: "SHA-256" },
        namedCurve: "P-256"
      };
    case "ES384":
      return {
        name: "ECDSA",
        hash: { name: "SHA-384" },
        namedCurve: "P-384"
      };
    case "ES512":
      return {
        name: "ECDSA",
        hash: { name: "SHA-512" },
        namedCurve: "P-521"
      };
    case "EdDSA":
      return {
        name: "Ed25519",
        namedCurve: "Ed25519"
      };
    default:
      throw new JwtAlgorithmNotImplemented(name);
  }
}
__name(getKeyAlgorithm, "getKeyAlgorithm");
function isCryptoKey(key) {
  if (getRuntimeKey() === "node" && !!crypto.webcrypto) return key instanceof crypto.webcrypto.CryptoKey;
  return key instanceof CryptoKey;
}
__name(isCryptoKey, "isCryptoKey");

// node_modules/hono/dist/utils/jwt/jwt.js
var encodeJwtPart = /* @__PURE__ */ __name((part) => encodeBase64Url(utf8Encoder.encode(JSON.stringify(part)).buffer).replace(/=/g, ""), "encodeJwtPart");
var encodeSignaturePart = /* @__PURE__ */ __name((buf) => encodeBase64Url(buf).replace(/=/g, ""), "encodeSignaturePart");
var decodeJwtPart = /* @__PURE__ */ __name((part) => JSON.parse(utf8Decoder.decode(decodeBase64Url(part))), "decodeJwtPart");
var normalizeTyp = /* @__PURE__ */ __name((typ) => typ.toLowerCase().replace(/^application\//, ""), "normalizeTyp");
var isTyp = /* @__PURE__ */ __name((value, expected) => typeof value === "string" && [expected].flat().some((typ) => normalizeTyp(typ) === normalizeTyp(value)), "isTyp");
function isTokenHeader(obj, typ) {
  if (typeof obj === "object" && obj !== null) {
    const objWithAlg = obj;
    return "alg" in objWithAlg && Object.values(AlgorithmTypes).includes(objWithAlg.alg) && (typ === void 0 ? !("typ" in objWithAlg) || isTyp(objWithAlg.typ, "JWT") : isTyp(objWithAlg.typ, typ)) && !("crit" in objWithAlg);
  }
  return false;
}
__name(isTokenHeader, "isTokenHeader");
var sign = /* @__PURE__ */ __name(async (payload, privateKey, alg = "HS256") => {
  const encodedPayload = encodeJwtPart(payload);
  let encodedHeader;
  if (typeof privateKey === "object" && "alg" in privateKey) {
    alg = privateKey.alg;
    encodedHeader = encodeJwtPart({
      alg,
      typ: "JWT",
      kid: privateKey.kid
    });
  } else encodedHeader = encodeJwtPart({
    alg,
    typ: "JWT"
  });
  const partialToken = `${encodedHeader}.${encodedPayload}`;
  const signaturePart = await signing(privateKey, alg, utf8Encoder.encode(partialToken));
  return `${partialToken}.${encodeSignaturePart(signaturePart)}`;
}, "sign");
var verify = /* @__PURE__ */ __name(async (token, publicKey, algOrOptions) => {
  if (!algOrOptions) throw new JwtAlgorithmRequired();
  const { alg, iss, nbf = true, exp = true, iat = true, aud, typ } = typeof algOrOptions === "string" ? { alg: algOrOptions } : algOrOptions;
  if (!alg) throw new JwtAlgorithmRequired();
  const tokenParts = token.split(".");
  if (tokenParts.length !== 3) throw new JwtTokenInvalid(token);
  const { header: header2, payload } = decode(token);
  if (!isTokenHeader(header2, typ)) throw new JwtHeaderInvalid(header2);
  if (header2.alg !== alg) throw new JwtAlgorithmMismatch(alg, header2.alg);
  const now = Math.floor(Date.now() / 1e3);
  if (nbf && payload.nbf !== void 0) {
    if (typeof payload.nbf !== "number" || !Number.isFinite(payload.nbf) || payload.nbf > now) throw new JwtTokenNotBefore(token);
  }
  if (exp && payload.exp !== void 0) {
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || payload.exp <= now) throw new JwtTokenExpired(token);
  }
  if (iat && payload.iat !== void 0) {
    if (typeof payload.iat !== "number" || !Number.isFinite(payload.iat) || now < payload.iat) throw new JwtTokenIssuedAt(now, payload.iat);
  }
  if (iss) {
    if (!payload.iss) throw new JwtTokenIssuer(iss, null);
    if (typeof iss === "string" && payload.iss !== iss) throw new JwtTokenIssuer(iss, payload.iss);
    if (iss instanceof RegExp && !iss.test(payload.iss)) throw new JwtTokenIssuer(iss, payload.iss);
  }
  if (aud) {
    if (!payload.aud) throw new JwtPayloadRequiresAud(payload);
    if (!(Array.isArray(payload.aud) ? payload.aud : [payload.aud]).some((payloadAud) => aud instanceof RegExp ? aud.test(payloadAud) : typeof aud === "string" ? payloadAud === aud : Array.isArray(aud) && aud.includes(payloadAud))) throw new JwtTokenAudience(aud, payload.aud);
  }
  const headerPayload = token.substring(0, token.lastIndexOf("."));
  let signature;
  try {
    signature = decodeBase64Url(tokenParts[2]);
  } catch {
    throw new JwtTokenInvalid(token);
  }
  if (encodeSignaturePart(signature.buffer) !== tokenParts[2]) throw new JwtTokenInvalid(token);
  if (!await verifying(publicKey, alg, signature, utf8Encoder.encode(headerPayload))) throw new JwtTokenSignatureMismatched(token);
  return payload;
}, "verify");
var symmetricAlgorithms = [
  "HS256",
  "HS384",
  "HS512"
];
var verifyWithJwks = /* @__PURE__ */ __name(async (token, options, init) => {
  const verifyOpts = options.verification || {};
  const header2 = decodeHeader(token);
  if (!isTokenHeader(header2, verifyOpts.typ)) throw new JwtHeaderInvalid(header2);
  if (!header2.kid) throw new JwtHeaderRequiresKid(header2);
  if (symmetricAlgorithms.includes(header2.alg)) throw new JwtSymmetricAlgorithmNotAllowed(header2.alg);
  if (!options.allowedAlgorithms.includes(header2.alg)) throw new JwtAlgorithmNotAllowed(header2.alg, options.allowedAlgorithms);
  let verifyKeys = options.keys ? [...options.keys] : void 0;
  if (options.jwks_uri) {
    const response = await fetch(options.jwks_uri, init);
    if (!response.ok) throw new Error(`failed to fetch JWKS from ${options.jwks_uri}`);
    const data = await response.json();
    if (!data.keys) throw new Error('invalid JWKS response. "keys" field is missing');
    if (!Array.isArray(data.keys)) throw new Error('invalid JWKS response. "keys" field is not an array');
    verifyKeys ??= [];
    verifyKeys.push(...data.keys);
  } else if (!verifyKeys) throw new Error('verifyWithJwks requires options for either "keys" or "jwks_uri" or both');
  const matchingKey = verifyKeys.find((key) => key.kid === header2.kid);
  if (!matchingKey) throw new JwtTokenInvalid(token);
  if (matchingKey.alg && matchingKey.alg !== header2.alg) throw new JwtAlgorithmMismatch(matchingKey.alg, header2.alg);
  return await verify(token, matchingKey, {
    alg: header2.alg,
    ...verifyOpts
  });
}, "verifyWithJwks");
var decode = /* @__PURE__ */ __name((token) => {
  const parts = token.split(".");
  if (parts.length !== 3) throw new JwtTokenInvalid(token);
  try {
    return {
      header: decodeJwtPart(parts[0]),
      payload: decodeJwtPart(parts[1])
    };
  } catch {
    throw new JwtTokenInvalid(token);
  }
}, "decode");
var decodeHeader = /* @__PURE__ */ __name((token) => {
  const parts = token.split(".");
  if (parts.length !== 3) throw new JwtTokenInvalid(token);
  try {
    return decodeJwtPart(parts[0]);
  } catch {
    throw new JwtTokenInvalid(token);
  }
}, "decodeHeader");

// node_modules/hono/dist/utils/jwt/index.js
var Jwt = {
  sign,
  verify,
  decode,
  verifyWithJwks
};

// node_modules/hono/dist/middleware/jwt/jwt.js
var verifyWithJwks2 = Jwt.verifyWithJwks;
var verify2 = Jwt.verify;
var decode2 = Jwt.decode;
var sign2 = Jwt.sign;

// node_modules/bcryptjs/index.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
import nodeCrypto from "crypto";
var randomFallback = null;
function randomBytes(len) {
  try {
    return crypto.getRandomValues(new Uint8Array(len));
  } catch {
  }
  try {
    return nodeCrypto.randomBytes(len);
  } catch {
  }
  if (!randomFallback) {
    throw Error(
      "Neither WebCryptoAPI nor a crypto module is available. Use bcrypt.setRandomFallback to set an alternative"
    );
  }
  return randomFallback(len);
}
__name(randomBytes, "randomBytes");
function setRandomFallback(random) {
  randomFallback = random;
}
__name(setRandomFallback, "setRandomFallback");
function genSaltSync(rounds, seed_length) {
  rounds = rounds || GENSALT_DEFAULT_LOG2_ROUNDS;
  if (typeof rounds !== "number")
    throw Error(
      "Illegal arguments: " + typeof rounds + ", " + typeof seed_length
    );
  if (rounds < 4) rounds = 4;
  else if (rounds > 31) rounds = 31;
  var salt = [];
  salt.push("$2b$");
  if (rounds < 10) salt.push("0");
  salt.push(rounds.toString());
  salt.push("$");
  salt.push(base64_encode(randomBytes(BCRYPT_SALT_LEN), BCRYPT_SALT_LEN));
  return salt.join("");
}
__name(genSaltSync, "genSaltSync");
function genSalt(rounds, seed_length, callback) {
  if (typeof seed_length === "function")
    callback = seed_length, seed_length = void 0;
  if (typeof rounds === "function") callback = rounds, rounds = void 0;
  if (typeof rounds === "undefined") rounds = GENSALT_DEFAULT_LOG2_ROUNDS;
  else if (typeof rounds !== "number")
    throw Error("illegal arguments: " + typeof rounds);
  function _async(callback2) {
    nextTick2(function() {
      try {
        callback2(null, genSaltSync(rounds));
      } catch (err) {
        callback2(err);
      }
    });
  }
  __name(_async, "_async");
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
__name(genSalt, "genSalt");
function hashSync(password, salt) {
  if (typeof salt === "undefined") salt = GENSALT_DEFAULT_LOG2_ROUNDS;
  if (typeof salt === "number") salt = genSaltSync(salt);
  if (typeof password !== "string" || typeof salt !== "string")
    throw Error("Illegal arguments: " + typeof password + ", " + typeof salt);
  return _hash(password, salt);
}
__name(hashSync, "hashSync");
function hash(password, salt, callback, progressCallback) {
  function _async(callback2) {
    if (typeof password === "string" && typeof salt === "number")
      genSalt(salt, function(err, salt2) {
        _hash(password, salt2, callback2, progressCallback);
      });
    else if (typeof password === "string" && typeof salt === "string")
      _hash(password, salt, callback2, progressCallback);
    else
      nextTick2(
        callback2.bind(
          this,
          Error("Illegal arguments: " + typeof password + ", " + typeof salt)
        )
      );
  }
  __name(_async, "_async");
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
__name(hash, "hash");
function safeStringCompare(known, unknown) {
  var diff = known.length ^ unknown.length;
  for (var i = 0; i < known.length; ++i) {
    diff |= known.charCodeAt(i) ^ unknown.charCodeAt(i);
  }
  return diff === 0;
}
__name(safeStringCompare, "safeStringCompare");
function compareSync(password, hash2) {
  if (typeof password !== "string" || typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof password + ", " + typeof hash2);
  if (hash2.length !== 60) return false;
  return safeStringCompare(
    hashSync(password, hash2.substring(0, hash2.length - 31)),
    hash2
  );
}
__name(compareSync, "compareSync");
function compare(password, hashValue, callback, progressCallback) {
  function _async(callback2) {
    if (typeof password !== "string" || typeof hashValue !== "string") {
      nextTick2(
        callback2.bind(
          this,
          Error(
            "Illegal arguments: " + typeof password + ", " + typeof hashValue
          )
        )
      );
      return;
    }
    if (hashValue.length !== 60) {
      nextTick2(callback2.bind(this, null, false));
      return;
    }
    hash(
      password,
      hashValue.substring(0, 29),
      function(err, comp) {
        if (err) callback2(err);
        else callback2(null, safeStringCompare(comp, hashValue));
      },
      progressCallback
    );
  }
  __name(_async, "_async");
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
__name(compare, "compare");
function getRounds(hash2) {
  if (typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof hash2);
  return parseInt(hash2.split("$")[2], 10);
}
__name(getRounds, "getRounds");
function getSalt(hash2) {
  if (typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof hash2);
  if (hash2.length !== 60)
    throw Error("Illegal hash length: " + hash2.length + " != 60");
  return hash2.substring(0, 29);
}
__name(getSalt, "getSalt");
function truncates(password) {
  if (typeof password !== "string")
    throw Error("Illegal arguments: " + typeof password);
  return utf8Length(password) > 72;
}
__name(truncates, "truncates");
var nextTick2 = typeof setImmediate === "function" ? setImmediate : typeof scheduler === "object" && typeof scheduler.postTask === "function" ? scheduler.postTask.bind(scheduler) : setTimeout;
function utf8Length(string) {
  var len = 0, c = 0;
  for (var i = 0; i < string.length; ++i) {
    c = string.charCodeAt(i);
    if (c < 128) len += 1;
    else if (c < 2048) len += 2;
    else if ((c & 64512) === 55296 && (string.charCodeAt(i + 1) & 64512) === 56320) {
      ++i;
      len += 4;
    } else len += 3;
  }
  return len;
}
__name(utf8Length, "utf8Length");
function utf8Array(string) {
  var offset = 0, c1, c2;
  var buffer = new Array(utf8Length(string));
  for (var i = 0, k = string.length; i < k; ++i) {
    c1 = string.charCodeAt(i);
    if (c1 < 128) {
      buffer[offset++] = c1;
    } else if (c1 < 2048) {
      buffer[offset++] = c1 >> 6 | 192;
      buffer[offset++] = c1 & 63 | 128;
    } else if ((c1 & 64512) === 55296 && ((c2 = string.charCodeAt(i + 1)) & 64512) === 56320) {
      c1 = 65536 + ((c1 & 1023) << 10) + (c2 & 1023);
      ++i;
      buffer[offset++] = c1 >> 18 | 240;
      buffer[offset++] = c1 >> 12 & 63 | 128;
      buffer[offset++] = c1 >> 6 & 63 | 128;
      buffer[offset++] = c1 & 63 | 128;
    } else {
      buffer[offset++] = c1 >> 12 | 224;
      buffer[offset++] = c1 >> 6 & 63 | 128;
      buffer[offset++] = c1 & 63 | 128;
    }
  }
  return buffer;
}
__name(utf8Array, "utf8Array");
var BASE64_CODE = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split("");
var BASE64_INDEX = [
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  1,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  27,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  28,
  29,
  30,
  31,
  32,
  33,
  34,
  35,
  36,
  37,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  45,
  46,
  47,
  48,
  49,
  50,
  51,
  52,
  53,
  -1,
  -1,
  -1,
  -1,
  -1
];
function base64_encode(b, len) {
  var off2 = 0, rs = [], c1, c2;
  if (len <= 0 || len > b.length) throw Error("Illegal len: " + len);
  while (off2 < len) {
    c1 = b[off2++] & 255;
    rs.push(BASE64_CODE[c1 >> 2 & 63]);
    c1 = (c1 & 3) << 4;
    if (off2 >= len) {
      rs.push(BASE64_CODE[c1 & 63]);
      break;
    }
    c2 = b[off2++] & 255;
    c1 |= c2 >> 4 & 15;
    rs.push(BASE64_CODE[c1 & 63]);
    c1 = (c2 & 15) << 2;
    if (off2 >= len) {
      rs.push(BASE64_CODE[c1 & 63]);
      break;
    }
    c2 = b[off2++] & 255;
    c1 |= c2 >> 6 & 3;
    rs.push(BASE64_CODE[c1 & 63]);
    rs.push(BASE64_CODE[c2 & 63]);
  }
  return rs.join("");
}
__name(base64_encode, "base64_encode");
function base64_decode(s, len) {
  var off2 = 0, slen = s.length, olen = 0, rs = [], c1, c2, c3, c4, o, code;
  if (len <= 0) throw Error("Illegal len: " + len);
  while (off2 < slen - 1 && olen < len) {
    code = s.charCodeAt(off2++);
    c1 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    code = s.charCodeAt(off2++);
    c2 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    if (c1 == -1 || c2 == -1) break;
    o = c1 << 2 >>> 0;
    o |= (c2 & 48) >> 4;
    rs.push(String.fromCharCode(o));
    if (++olen >= len || off2 >= slen) break;
    code = s.charCodeAt(off2++);
    c3 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    if (c3 == -1) break;
    o = (c2 & 15) << 4 >>> 0;
    o |= (c3 & 60) >> 2;
    rs.push(String.fromCharCode(o));
    if (++olen >= len || off2 >= slen) break;
    code = s.charCodeAt(off2++);
    c4 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    o = (c3 & 3) << 6 >>> 0;
    o |= c4;
    rs.push(String.fromCharCode(o));
    ++olen;
  }
  var res = [];
  for (off2 = 0; off2 < olen; off2++) res.push(rs[off2].charCodeAt(0));
  return res;
}
__name(base64_decode, "base64_decode");
var BCRYPT_SALT_LEN = 16;
var GENSALT_DEFAULT_LOG2_ROUNDS = 10;
var BLOWFISH_NUM_ROUNDS = 16;
var MAX_EXECUTION_TIME = 100;
var P_ORIG = [
  608135816,
  2242054355,
  320440878,
  57701188,
  2752067618,
  698298832,
  137296536,
  3964562569,
  1160258022,
  953160567,
  3193202383,
  887688300,
  3232508343,
  3380367581,
  1065670069,
  3041331479,
  2450970073,
  2306472731
];
var S_ORIG = [
  3509652390,
  2564797868,
  805139163,
  3491422135,
  3101798381,
  1780907670,
  3128725573,
  4046225305,
  614570311,
  3012652279,
  134345442,
  2240740374,
  1667834072,
  1901547113,
  2757295779,
  4103290238,
  227898511,
  1921955416,
  1904987480,
  2182433518,
  2069144605,
  3260701109,
  2620446009,
  720527379,
  3318853667,
  677414384,
  3393288472,
  3101374703,
  2390351024,
  1614419982,
  1822297739,
  2954791486,
  3608508353,
  3174124327,
  2024746970,
  1432378464,
  3864339955,
  2857741204,
  1464375394,
  1676153920,
  1439316330,
  715854006,
  3033291828,
  289532110,
  2706671279,
  2087905683,
  3018724369,
  1668267050,
  732546397,
  1947742710,
  3462151702,
  2609353502,
  2950085171,
  1814351708,
  2050118529,
  680887927,
  999245976,
  1800124847,
  3300911131,
  1713906067,
  1641548236,
  4213287313,
  1216130144,
  1575780402,
  4018429277,
  3917837745,
  3693486850,
  3949271944,
  596196993,
  3549867205,
  258830323,
  2213823033,
  772490370,
  2760122372,
  1774776394,
  2652871518,
  566650946,
  4142492826,
  1728879713,
  2882767088,
  1783734482,
  3629395816,
  2517608232,
  2874225571,
  1861159788,
  326777828,
  3124490320,
  2130389656,
  2716951837,
  967770486,
  1724537150,
  2185432712,
  2364442137,
  1164943284,
  2105845187,
  998989502,
  3765401048,
  2244026483,
  1075463327,
  1455516326,
  1322494562,
  910128902,
  469688178,
  1117454909,
  936433444,
  3490320968,
  3675253459,
  1240580251,
  122909385,
  2157517691,
  634681816,
  4142456567,
  3825094682,
  3061402683,
  2540495037,
  79693498,
  3249098678,
  1084186820,
  1583128258,
  426386531,
  1761308591,
  1047286709,
  322548459,
  995290223,
  1845252383,
  2603652396,
  3431023940,
  2942221577,
  3202600964,
  3727903485,
  1712269319,
  422464435,
  3234572375,
  1170764815,
  3523960633,
  3117677531,
  1434042557,
  442511882,
  3600875718,
  1076654713,
  1738483198,
  4213154764,
  2393238008,
  3677496056,
  1014306527,
  4251020053,
  793779912,
  2902807211,
  842905082,
  4246964064,
  1395751752,
  1040244610,
  2656851899,
  3396308128,
  445077038,
  3742853595,
  3577915638,
  679411651,
  2892444358,
  2354009459,
  1767581616,
  3150600392,
  3791627101,
  3102740896,
  284835224,
  4246832056,
  1258075500,
  768725851,
  2589189241,
  3069724005,
  3532540348,
  1274779536,
  3789419226,
  2764799539,
  1660621633,
  3471099624,
  4011903706,
  913787905,
  3497959166,
  737222580,
  2514213453,
  2928710040,
  3937242737,
  1804850592,
  3499020752,
  2949064160,
  2386320175,
  2390070455,
  2415321851,
  4061277028,
  2290661394,
  2416832540,
  1336762016,
  1754252060,
  3520065937,
  3014181293,
  791618072,
  3188594551,
  3933548030,
  2332172193,
  3852520463,
  3043980520,
  413987798,
  3465142937,
  3030929376,
  4245938359,
  2093235073,
  3534596313,
  375366246,
  2157278981,
  2479649556,
  555357303,
  3870105701,
  2008414854,
  3344188149,
  4221384143,
  3956125452,
  2067696032,
  3594591187,
  2921233993,
  2428461,
  544322398,
  577241275,
  1471733935,
  610547355,
  4027169054,
  1432588573,
  1507829418,
  2025931657,
  3646575487,
  545086370,
  48609733,
  2200306550,
  1653985193,
  298326376,
  1316178497,
  3007786442,
  2064951626,
  458293330,
  2589141269,
  3591329599,
  3164325604,
  727753846,
  2179363840,
  146436021,
  1461446943,
  4069977195,
  705550613,
  3059967265,
  3887724982,
  4281599278,
  3313849956,
  1404054877,
  2845806497,
  146425753,
  1854211946,
  1266315497,
  3048417604,
  3681880366,
  3289982499,
  290971e4,
  1235738493,
  2632868024,
  2414719590,
  3970600049,
  1771706367,
  1449415276,
  3266420449,
  422970021,
  1963543593,
  2690192192,
  3826793022,
  1062508698,
  1531092325,
  1804592342,
  2583117782,
  2714934279,
  4024971509,
  1294809318,
  4028980673,
  1289560198,
  2221992742,
  1669523910,
  35572830,
  157838143,
  1052438473,
  1016535060,
  1802137761,
  1753167236,
  1386275462,
  3080475397,
  2857371447,
  1040679964,
  2145300060,
  2390574316,
  1461121720,
  2956646967,
  4031777805,
  4028374788,
  33600511,
  2920084762,
  1018524850,
  629373528,
  3691585981,
  3515945977,
  2091462646,
  2486323059,
  586499841,
  988145025,
  935516892,
  3367335476,
  2599673255,
  2839830854,
  265290510,
  3972581182,
  2759138881,
  3795373465,
  1005194799,
  847297441,
  406762289,
  1314163512,
  1332590856,
  1866599683,
  4127851711,
  750260880,
  613907577,
  1450815602,
  3165620655,
  3734664991,
  3650291728,
  3012275730,
  3704569646,
  1427272223,
  778793252,
  1343938022,
  2676280711,
  2052605720,
  1946737175,
  3164576444,
  3914038668,
  3967478842,
  3682934266,
  1661551462,
  3294938066,
  4011595847,
  840292616,
  3712170807,
  616741398,
  312560963,
  711312465,
  1351876610,
  322626781,
  1910503582,
  271666773,
  2175563734,
  1594956187,
  70604529,
  3617834859,
  1007753275,
  1495573769,
  4069517037,
  2549218298,
  2663038764,
  504708206,
  2263041392,
  3941167025,
  2249088522,
  1514023603,
  1998579484,
  1312622330,
  694541497,
  2582060303,
  2151582166,
  1382467621,
  776784248,
  2618340202,
  3323268794,
  2497899128,
  2784771155,
  503983604,
  4076293799,
  907881277,
  423175695,
  432175456,
  1378068232,
  4145222326,
  3954048622,
  3938656102,
  3820766613,
  2793130115,
  2977904593,
  26017576,
  3274890735,
  3194772133,
  1700274565,
  1756076034,
  4006520079,
  3677328699,
  720338349,
  1533947780,
  354530856,
  688349552,
  3973924725,
  1637815568,
  332179504,
  3949051286,
  53804574,
  2852348879,
  3044236432,
  1282449977,
  3583942155,
  3416972820,
  4006381244,
  1617046695,
  2628476075,
  3002303598,
  1686838959,
  431878346,
  2686675385,
  1700445008,
  1080580658,
  1009431731,
  832498133,
  3223435511,
  2605976345,
  2271191193,
  2516031870,
  1648197032,
  4164389018,
  2548247927,
  300782431,
  375919233,
  238389289,
  3353747414,
  2531188641,
  2019080857,
  1475708069,
  455242339,
  2609103871,
  448939670,
  3451063019,
  1395535956,
  2413381860,
  1841049896,
  1491858159,
  885456874,
  4264095073,
  4001119347,
  1565136089,
  3898914787,
  1108368660,
  540939232,
  1173283510,
  2745871338,
  3681308437,
  4207628240,
  3343053890,
  4016749493,
  1699691293,
  1103962373,
  3625875870,
  2256883143,
  3830138730,
  1031889488,
  3479347698,
  1535977030,
  4236805024,
  3251091107,
  2132092099,
  1774941330,
  1199868427,
  1452454533,
  157007616,
  2904115357,
  342012276,
  595725824,
  1480756522,
  206960106,
  497939518,
  591360097,
  863170706,
  2375253569,
  3596610801,
  1814182875,
  2094937945,
  3421402208,
  1082520231,
  3463918190,
  2785509508,
  435703966,
  3908032597,
  1641649973,
  2842273706,
  3305899714,
  1510255612,
  2148256476,
  2655287854,
  3276092548,
  4258621189,
  236887753,
  3681803219,
  274041037,
  1734335097,
  3815195456,
  3317970021,
  1899903192,
  1026095262,
  4050517792,
  356393447,
  2410691914,
  3873677099,
  3682840055,
  3913112168,
  2491498743,
  4132185628,
  2489919796,
  1091903735,
  1979897079,
  3170134830,
  3567386728,
  3557303409,
  857797738,
  1136121015,
  1342202287,
  507115054,
  2535736646,
  337727348,
  3213592640,
  1301675037,
  2528481711,
  1895095763,
  1721773893,
  3216771564,
  62756741,
  2142006736,
  835421444,
  2531993523,
  1442658625,
  3659876326,
  2882144922,
  676362277,
  1392781812,
  170690266,
  3921047035,
  1759253602,
  3611846912,
  1745797284,
  664899054,
  1329594018,
  3901205900,
  3045908486,
  2062866102,
  2865634940,
  3543621612,
  3464012697,
  1080764994,
  553557557,
  3656615353,
  3996768171,
  991055499,
  499776247,
  1265440854,
  648242737,
  3940784050,
  980351604,
  3713745714,
  1749149687,
  3396870395,
  4211799374,
  3640570775,
  1161844396,
  3125318951,
  1431517754,
  545492359,
  4268468663,
  3499529547,
  1437099964,
  2702547544,
  3433638243,
  2581715763,
  2787789398,
  1060185593,
  1593081372,
  2418618748,
  4260947970,
  69676912,
  2159744348,
  86519011,
  2512459080,
  3838209314,
  1220612927,
  3339683548,
  133810670,
  1090789135,
  1078426020,
  1569222167,
  845107691,
  3583754449,
  4072456591,
  1091646820,
  628848692,
  1613405280,
  3757631651,
  526609435,
  236106946,
  48312990,
  2942717905,
  3402727701,
  1797494240,
  859738849,
  992217954,
  4005476642,
  2243076622,
  3870952857,
  3732016268,
  765654824,
  3490871365,
  2511836413,
  1685915746,
  3888969200,
  1414112111,
  2273134842,
  3281911079,
  4080962846,
  172450625,
  2569994100,
  980381355,
  4109958455,
  2819808352,
  2716589560,
  2568741196,
  3681446669,
  3329971472,
  1835478071,
  660984891,
  3704678404,
  4045999559,
  3422617507,
  3040415634,
  1762651403,
  1719377915,
  3470491036,
  2693910283,
  3642056355,
  3138596744,
  1364962596,
  2073328063,
  1983633131,
  926494387,
  3423689081,
  2150032023,
  4096667949,
  1749200295,
  3328846651,
  309677260,
  2016342300,
  1779581495,
  3079819751,
  111262694,
  1274766160,
  443224088,
  298511866,
  1025883608,
  3806446537,
  1145181785,
  168956806,
  3641502830,
  3584813610,
  1689216846,
  3666258015,
  3200248200,
  1692713982,
  2646376535,
  4042768518,
  1618508792,
  1610833997,
  3523052358,
  4130873264,
  2001055236,
  3610705100,
  2202168115,
  4028541809,
  2961195399,
  1006657119,
  2006996926,
  3186142756,
  1430667929,
  3210227297,
  1314452623,
  4074634658,
  4101304120,
  2273951170,
  1399257539,
  3367210612,
  3027628629,
  1190975929,
  2062231137,
  2333990788,
  2221543033,
  2438960610,
  1181637006,
  548689776,
  2362791313,
  3372408396,
  3104550113,
  3145860560,
  296247880,
  1970579870,
  3078560182,
  3769228297,
  1714227617,
  3291629107,
  3898220290,
  166772364,
  1251581989,
  493813264,
  448347421,
  195405023,
  2709975567,
  677966185,
  3703036547,
  1463355134,
  2715995803,
  1338867538,
  1343315457,
  2802222074,
  2684532164,
  233230375,
  2599980071,
  2000651841,
  3277868038,
  1638401717,
  4028070440,
  3237316320,
  6314154,
  819756386,
  300326615,
  590932579,
  1405279636,
  3267499572,
  3150704214,
  2428286686,
  3959192993,
  3461946742,
  1862657033,
  1266418056,
  963775037,
  2089974820,
  2263052895,
  1917689273,
  448879540,
  3550394620,
  3981727096,
  150775221,
  3627908307,
  1303187396,
  508620638,
  2975983352,
  2726630617,
  1817252668,
  1876281319,
  1457606340,
  908771278,
  3720792119,
  3617206836,
  2455994898,
  1729034894,
  1080033504,
  976866871,
  3556439503,
  2881648439,
  1522871579,
  1555064734,
  1336096578,
  3548522304,
  2579274686,
  3574697629,
  3205460757,
  3593280638,
  3338716283,
  3079412587,
  564236357,
  2993598910,
  1781952180,
  1464380207,
  3163844217,
  3332601554,
  1699332808,
  1393555694,
  1183702653,
  3581086237,
  1288719814,
  691649499,
  2847557200,
  2895455976,
  3193889540,
  2717570544,
  1781354906,
  1676643554,
  2592534050,
  3230253752,
  1126444790,
  2770207658,
  2633158820,
  2210423226,
  2615765581,
  2414155088,
  3127139286,
  673620729,
  2805611233,
  1269405062,
  4015350505,
  3341807571,
  4149409754,
  1057255273,
  2012875353,
  2162469141,
  2276492801,
  2601117357,
  993977747,
  3918593370,
  2654263191,
  753973209,
  36408145,
  2530585658,
  25011837,
  3520020182,
  2088578344,
  530523599,
  2918365339,
  1524020338,
  1518925132,
  3760827505,
  3759777254,
  1202760957,
  3985898139,
  3906192525,
  674977740,
  4174734889,
  2031300136,
  2019492241,
  3983892565,
  4153806404,
  3822280332,
  352677332,
  2297720250,
  60907813,
  90501309,
  3286998549,
  1016092578,
  2535922412,
  2839152426,
  457141659,
  509813237,
  4120667899,
  652014361,
  1966332200,
  2975202805,
  55981186,
  2327461051,
  676427537,
  3255491064,
  2882294119,
  3433927263,
  1307055953,
  942726286,
  933058658,
  2468411793,
  3933900994,
  4215176142,
  1361170020,
  2001714738,
  2830558078,
  3274259782,
  1222529897,
  1679025792,
  2729314320,
  3714953764,
  1770335741,
  151462246,
  3013232138,
  1682292957,
  1483529935,
  471910574,
  1539241949,
  458788160,
  3436315007,
  1807016891,
  3718408830,
  978976581,
  1043663428,
  3165965781,
  1927990952,
  4200891579,
  2372276910,
  3208408903,
  3533431907,
  1412390302,
  2931980059,
  4132332400,
  1947078029,
  3881505623,
  4168226417,
  2941484381,
  1077988104,
  1320477388,
  886195818,
  18198404,
  3786409e3,
  2509781533,
  112762804,
  3463356488,
  1866414978,
  891333506,
  18488651,
  661792760,
  1628790961,
  3885187036,
  3141171499,
  876946877,
  2693282273,
  1372485963,
  791857591,
  2686433993,
  3759982718,
  3167212022,
  3472953795,
  2716379847,
  445679433,
  3561995674,
  3504004811,
  3574258232,
  54117162,
  3331405415,
  2381918588,
  3769707343,
  4154350007,
  1140177722,
  4074052095,
  668550556,
  3214352940,
  367459370,
  261225585,
  2610173221,
  4209349473,
  3468074219,
  3265815641,
  314222801,
  3066103646,
  3808782860,
  282218597,
  3406013506,
  3773591054,
  379116347,
  1285071038,
  846784868,
  2669647154,
  3771962079,
  3550491691,
  2305946142,
  453669953,
  1268987020,
  3317592352,
  3279303384,
  3744833421,
  2610507566,
  3859509063,
  266596637,
  3847019092,
  517658769,
  3462560207,
  3443424879,
  370717030,
  4247526661,
  2224018117,
  4143653529,
  4112773975,
  2788324899,
  2477274417,
  1456262402,
  2901442914,
  1517677493,
  1846949527,
  2295493580,
  3734397586,
  2176403920,
  1280348187,
  1908823572,
  3871786941,
  846861322,
  1172426758,
  3287448474,
  3383383037,
  1655181056,
  3139813346,
  901632758,
  1897031941,
  2986607138,
  3066810236,
  3447102507,
  1393639104,
  373351379,
  950779232,
  625454576,
  3124240540,
  4148612726,
  2007998917,
  544563296,
  2244738638,
  2330496472,
  2058025392,
  1291430526,
  424198748,
  50039436,
  29584100,
  3605783033,
  2429876329,
  2791104160,
  1057563949,
  3255363231,
  3075367218,
  3463963227,
  1469046755,
  985887462
];
var C_ORIG = [
  1332899944,
  1700884034,
  1701343084,
  1684370003,
  1668446532,
  1869963892
];
function _encipher(lr, off2, P, S) {
  var n, l = lr[off2], r = lr[off2 + 1];
  l ^= P[0];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[1];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[2];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[3];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[4];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[5];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[6];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[7];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[8];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[9];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[10];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[11];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[12];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[13];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[14];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[15];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[16];
  lr[off2] = r ^ P[BLOWFISH_NUM_ROUNDS + 1];
  lr[off2 + 1] = l;
  return lr;
}
__name(_encipher, "_encipher");
function _streamtoword(data, offp) {
  for (var i = 0, word = 0; i < 4; ++i)
    word = word << 8 | data[offp] & 255, offp = (offp + 1) % data.length;
  return { key: word, offp };
}
__name(_streamtoword, "_streamtoword");
function _key(key, P, S) {
  var offset = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
  for (var i = 0; i < plen; i++)
    sw = _streamtoword(key, offset), offset = sw.offp, P[i] = P[i] ^ sw.key;
  for (i = 0; i < plen; i += 2)
    lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
  for (i = 0; i < slen; i += 2)
    lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
}
__name(_key, "_key");
function _ekskey(data, key, P, S) {
  var offp = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
  for (var i = 0; i < plen; i++)
    sw = _streamtoword(key, offp), offp = sw.offp, P[i] = P[i] ^ sw.key;
  offp = 0;
  for (i = 0; i < plen; i += 2)
    sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
  for (i = 0; i < slen; i += 2)
    sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
}
__name(_ekskey, "_ekskey");
function _crypt(b, salt, rounds, callback, progressCallback) {
  var cdata = C_ORIG.slice(), clen = cdata.length, err;
  if (rounds < 4 || rounds > 31) {
    err = Error("Illegal number of rounds (4-31): " + rounds);
    if (callback) {
      nextTick2(callback.bind(this, err));
      return;
    } else throw err;
  }
  if (salt.length !== BCRYPT_SALT_LEN) {
    err = Error(
      "Illegal salt length: " + salt.length + " != " + BCRYPT_SALT_LEN
    );
    if (callback) {
      nextTick2(callback.bind(this, err));
      return;
    } else throw err;
  }
  rounds = 1 << rounds >>> 0;
  var P, S, i = 0, j;
  if (typeof Int32Array === "function") {
    P = new Int32Array(P_ORIG);
    S = new Int32Array(S_ORIG);
  } else {
    P = P_ORIG.slice();
    S = S_ORIG.slice();
  }
  _ekskey(salt, b, P, S);
  function next() {
    if (progressCallback) progressCallback(i / rounds);
    if (i < rounds) {
      var start = Date.now();
      for (; i < rounds; ) {
        i = i + 1;
        _key(b, P, S);
        _key(salt, P, S);
        if (Date.now() - start > MAX_EXECUTION_TIME) break;
      }
    } else {
      for (i = 0; i < 64; i++)
        for (j = 0; j < clen >> 1; j++) _encipher(cdata, j << 1, P, S);
      var ret = [];
      for (i = 0; i < clen; i++)
        ret.push((cdata[i] >> 24 & 255) >>> 0), ret.push((cdata[i] >> 16 & 255) >>> 0), ret.push((cdata[i] >> 8 & 255) >>> 0), ret.push((cdata[i] & 255) >>> 0);
      if (callback) {
        callback(null, ret);
        return;
      } else return ret;
    }
    if (callback) nextTick2(next);
  }
  __name(next, "next");
  if (typeof callback !== "undefined") {
    next();
  } else {
    var res;
    while (true) if (typeof (res = next()) !== "undefined") return res || [];
  }
}
__name(_crypt, "_crypt");
function _hash(password, salt, callback, progressCallback) {
  var err;
  if (typeof password !== "string" || typeof salt !== "string") {
    err = Error("Invalid string / salt: Not a string");
    if (callback) {
      nextTick2(callback.bind(this, err));
      return;
    } else throw err;
  }
  var minor, offset;
  if (salt.charAt(0) !== "$" || salt.charAt(1) !== "2") {
    err = Error("Invalid salt version: " + salt.substring(0, 2));
    if (callback) {
      nextTick2(callback.bind(this, err));
      return;
    } else throw err;
  }
  if (salt.charAt(2) === "$") minor = String.fromCharCode(0), offset = 3;
  else {
    minor = salt.charAt(2);
    if (minor !== "a" && minor !== "b" && minor !== "y" || salt.charAt(3) !== "$") {
      err = Error("Invalid salt revision: " + salt.substring(2, 4));
      if (callback) {
        nextTick2(callback.bind(this, err));
        return;
      } else throw err;
    }
    offset = 4;
  }
  if (salt.charAt(offset + 2) > "$") {
    err = Error("Missing salt rounds");
    if (callback) {
      nextTick2(callback.bind(this, err));
      return;
    } else throw err;
  }
  var r1 = parseInt(salt.substring(offset, offset + 1), 10) * 10, r2 = parseInt(salt.substring(offset + 1, offset + 2), 10), rounds = r1 + r2, real_salt = salt.substring(offset + 3, offset + 25);
  password += minor >= "a" ? "\0" : "";
  var passwordb = utf8Array(password), saltb = base64_decode(real_salt, BCRYPT_SALT_LEN);
  function finish(bytes) {
    var res = [];
    res.push("$2");
    if (minor >= "a") res.push(minor);
    res.push("$");
    if (rounds < 10) res.push("0");
    res.push(rounds.toString());
    res.push("$");
    res.push(base64_encode(saltb, saltb.length));
    res.push(base64_encode(bytes, C_ORIG.length * 4 - 1));
    return res.join("");
  }
  __name(finish, "finish");
  if (typeof callback == "undefined")
    return finish(_crypt(passwordb, saltb, rounds));
  else {
    _crypt(
      passwordb,
      saltb,
      rounds,
      function(err2, bytes) {
        if (err2) callback(err2, null);
        else callback(null, finish(bytes));
      },
      progressCallback
    );
  }
}
__name(_hash, "_hash");
function encodeBase642(bytes, length) {
  return base64_encode(bytes, length);
}
__name(encodeBase642, "encodeBase64");
function decodeBase642(string, length) {
  return base64_decode(string, length);
}
__name(decodeBase642, "decodeBase64");
var bcryptjs_default = {
  setRandomFallback,
  genSaltSync,
  genSalt,
  hashSync,
  hash,
  compareSync,
  compare,
  getRounds,
  getSalt,
  truncates,
  encodeBase64: encodeBase642,
  decodeBase64: decodeBase642
};

// src/index.js
import { createHash, timingSafeEqual } from "node:crypto";

// src/email-service.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/resend/dist/index.mjs
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/postal-mime/src/postal-mime.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/postal-mime/src/mime-node.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/postal-mime/src/decode-strings.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var textEncoder = new TextEncoder();
var base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var base64Lookup = new Uint8Array(256);
for (let i = 0; i < base64Chars.length; i++) {
  base64Lookup[base64Chars.charCodeAt(i)] = i;
}
function decodeBase643(base64) {
  let bufferLength = Math.ceil(base64.length / 4) * 3;
  const len = base64.length;
  let p = 0;
  if (base64.length % 4 === 3) {
    bufferLength--;
  } else if (base64.length % 4 === 2) {
    bufferLength -= 2;
  } else if (base64[base64.length - 1] === "=") {
    bufferLength--;
    if (base64[base64.length - 2] === "=") {
      bufferLength--;
    }
  }
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const bytes = new Uint8Array(arrayBuffer);
  for (let i = 0; i < len; i += 4) {
    let encoded1 = base64Lookup[base64.charCodeAt(i)];
    let encoded2 = base64Lookup[base64.charCodeAt(i + 1)];
    let encoded3 = base64Lookup[base64.charCodeAt(i + 2)];
    let encoded4 = base64Lookup[base64.charCodeAt(i + 3)];
    bytes[p++] = encoded1 << 2 | encoded2 >> 4;
    bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
    bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
  }
  return arrayBuffer;
}
__name(decodeBase643, "decodeBase64");
var charsetAliases = /* @__PURE__ */ new Map([
  ["iso-8859-8-i", "iso-8859-8"],
  ["iso-8859-8-e", "iso-8859-8"]
]);
function getDecoder(charset) {
  charset = (charset || "utf8").trim().toLowerCase();
  charset = charsetAliases.get(charset) || charset;
  let decoder;
  try {
    decoder = new TextDecoder(charset);
  } catch (err) {
    decoder = new TextDecoder("windows-1252");
  }
  return decoder;
}
__name(getDecoder, "getDecoder");
async function blobToArrayBuffer(blob) {
  if ("arrayBuffer" in blob) {
    return await blob.arrayBuffer();
  }
  const fr = new FileReader();
  return new Promise((resolve, reject) => {
    fr.onload = function(e) {
      resolve(e.target.result);
    };
    fr.onerror = function(e) {
      reject(fr.error);
    };
    fr.readAsArrayBuffer(blob);
  });
}
__name(blobToArrayBuffer, "blobToArrayBuffer");
function getHex(c) {
  if (c >= 48 && c <= 57 || c >= 97 && c <= 102 || c >= 65 && c <= 70) {
    return String.fromCharCode(c);
  }
  return false;
}
__name(getHex, "getHex");
function decodeWord(charset, encoding, str) {
  let splitPos = charset.indexOf("*");
  if (splitPos >= 0) {
    charset = charset.substr(0, splitPos);
  }
  encoding = encoding.toUpperCase();
  let byteStr;
  if (encoding === "Q") {
    str = str.replace(/=\s+([0-9a-fA-F])/g, "=$1").replace(/[_\s]/g, " ");
    let buf = textEncoder.encode(str);
    let encodedBytes = [];
    for (let i = 0, len = buf.length; i < len; i++) {
      let c = buf[i];
      if (i <= len - 2 && c === 61) {
        let c1 = getHex(buf[i + 1]);
        let c2 = getHex(buf[i + 2]);
        if (c1 && c2) {
          let c3 = parseInt(c1 + c2, 16);
          encodedBytes.push(c3);
          i += 2;
          continue;
        }
      }
      encodedBytes.push(c);
    }
    byteStr = new ArrayBuffer(encodedBytes.length);
    let dataView = new DataView(byteStr);
    for (let i = 0, len = encodedBytes.length; i < len; i++) {
      dataView.setUint8(i, encodedBytes[i]);
    }
  } else if (encoding === "B") {
    byteStr = decodeBase643(str.replace(/[^a-zA-Z0-9\+\/=]+/g, ""));
  } else {
    byteStr = textEncoder.encode(str);
  }
  return getDecoder(charset).decode(byteStr);
}
__name(decodeWord, "decodeWord");
function decodeWords(str) {
  let joinString = true;
  let done = false;
  while (!done) {
    let result = (str || "").toString().replace(
      /(=\?([^?]+)\?[Bb]\?([^?]*)\?=)\s*(?==\?([^?]+)\?[Bb]\?[^?]*\?=)/g,
      (match2, left, chLeft, encodedLeftStr, chRight) => {
        if (!joinString) {
          return match2;
        }
        if (chLeft === chRight && encodedLeftStr.length % 4 === 0 && !/=$/.test(encodedLeftStr)) {
          return left + "__\0JOIN\0__";
        }
        return match2;
      }
    ).replace(
      /(=\?([^?]+)\?[Qq]\?[^?]*\?=)\s*(?==\?([^?]+)\?[Qq]\?[^?]*\?=)/g,
      (match2, left, chLeft, chRight) => {
        if (!joinString) {
          return match2;
        }
        if (chLeft === chRight) {
          return left + "__\0JOIN\0__";
        }
        return match2;
      }
    ).replace(/(\?=)?__\x00JOIN\x00__(=\?([^?]+)\?[QqBb]\?)?/g, "").replace(/(=\?[^?]+\?[QqBb]\?[^?]*\?=)\s+(?==\?[^?]+\?[QqBb]\?[^?]*\?=)/g, "$1").replace(
      /=\?([\w_\-*]+)\?([QqBb])\?([^?]*)\?=/g,
      (m, charset, encoding, text2) => decodeWord(charset, encoding, text2)
    );
    if (joinString && result.indexOf("\uFFFD") >= 0) {
      joinString = false;
    } else {
      return result;
    }
  }
}
__name(decodeWords, "decodeWords");
function decodeURIComponentWithCharset(encodedStr, charset) {
  charset = charset || "utf-8";
  let encodedBytes = [];
  for (let i = 0; i < encodedStr.length; i++) {
    let c = encodedStr.charAt(i);
    if (c === "%" && /^[a-f0-9]{2}/i.test(encodedStr.substr(i + 1, 2))) {
      let byte = encodedStr.substr(i + 1, 2);
      i += 2;
      encodedBytes.push(parseInt(byte, 16));
    } else if (c.charCodeAt(0) > 126) {
      c = textEncoder.encode(c);
      for (let j = 0; j < c.length; j++) {
        encodedBytes.push(c[j]);
      }
    } else {
      encodedBytes.push(c.charCodeAt(0));
    }
  }
  const byteStr = new ArrayBuffer(encodedBytes.length);
  const dataView = new DataView(byteStr);
  for (let i = 0, len = encodedBytes.length; i < len; i++) {
    dataView.setUint8(i, encodedBytes[i]);
  }
  return getDecoder(charset).decode(byteStr);
}
__name(decodeURIComponentWithCharset, "decodeURIComponentWithCharset");
function decodeParameterValueContinuations(header2) {
  let paramKeys = /* @__PURE__ */ new Map();
  Object.keys(header2.params).forEach((key) => {
    let match2 = key.match(/\*((\d+)\*?)?$/);
    if (!match2) {
      return;
    }
    let actualKey = key.substr(0, match2.index).toLowerCase();
    let nr = Number(match2[2]) || 0;
    let paramVal;
    if (!paramKeys.has(actualKey)) {
      paramVal = {
        charset: false,
        values: []
      };
      paramKeys.set(actualKey, paramVal);
    } else {
      paramVal = paramKeys.get(actualKey);
    }
    let value = header2.params[key];
    if (nr === 0 && match2[0].charAt(match2[0].length - 1) === "*" && (match2 = value.match(/^([^']*)'[^']*'(.*)$/))) {
      paramVal.charset = match2[1] || "utf-8";
      value = match2[2];
    }
    paramVal.values.push({ nr, value });
    delete header2.params[key];
  });
  paramKeys.forEach((paramVal, key) => {
    header2.params[key] = decodeURIComponentWithCharset(
      paramVal.values.sort((a, b) => a.nr - b.nr).map((a) => a.value).join(""),
      paramVal.charset
    );
  });
}
__name(decodeParameterValueContinuations, "decodeParameterValueContinuations");

// node_modules/postal-mime/src/pass-through-decoder.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var PassThroughDecoder = class {
  static {
    __name(this, "PassThroughDecoder");
  }
  constructor() {
    this.chunks = [];
  }
  update(line) {
    this.chunks.push(line);
    this.chunks.push("\n");
  }
  finalize() {
    return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
  }
};

// node_modules/postal-mime/src/base64-decoder.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var Base64Decoder = class {
  static {
    __name(this, "Base64Decoder");
  }
  constructor(opts) {
    opts = opts || {};
    this.decoder = opts.decoder || new TextDecoder();
    this.maxChunkSize = 100 * 1024;
    this.chunks = [];
    this.remainder = "";
  }
  update(buffer) {
    let str = this.decoder.decode(buffer);
    str = str.replace(/[^a-zA-Z0-9+\/]+/g, "");
    this.remainder += str;
    if (this.remainder.length >= this.maxChunkSize) {
      let allowedBytes = Math.floor(this.remainder.length / 4) * 4;
      let base64Str;
      if (allowedBytes === this.remainder.length) {
        base64Str = this.remainder;
        this.remainder = "";
      } else {
        base64Str = this.remainder.substr(0, allowedBytes);
        this.remainder = this.remainder.substr(allowedBytes);
      }
      if (base64Str.length) {
        this.chunks.push(decodeBase643(base64Str));
      }
    }
  }
  finalize() {
    if (this.remainder && !/^=+$/.test(this.remainder)) {
      this.chunks.push(decodeBase643(this.remainder));
    }
    return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
  }
};

// node_modules/postal-mime/src/qp-decoder.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var VALID_QP_REGEX = /^=[a-f0-9]{2}$/i;
var QP_SPLIT_REGEX = /(?==[a-f0-9]{2})/i;
var SOFT_LINE_BREAK_REGEX = /=\r?\n/g;
var PARTIAL_QP_ENDING_REGEX = /=[a-fA-F0-9]?$/;
var QPDecoder = class {
  static {
    __name(this, "QPDecoder");
  }
  constructor(opts) {
    opts = opts || {};
    this.decoder = opts.decoder || new TextDecoder();
    this.maxChunkSize = 100 * 1024;
    this.remainder = "";
    this.chunks = [];
  }
  decodeQPBytes(encodedBytes) {
    let buf = new ArrayBuffer(encodedBytes.length);
    let dataView = new DataView(buf);
    for (let i = 0, len = encodedBytes.length; i < len; i++) {
      dataView.setUint8(i, parseInt(encodedBytes[i], 16));
    }
    return buf;
  }
  decodeChunks(str) {
    str = str.replace(SOFT_LINE_BREAK_REGEX, "");
    let list = str.split(QP_SPLIT_REGEX);
    let encodedBytes = [];
    for (let part of list) {
      if (part.charAt(0) !== "=") {
        if (encodedBytes.length) {
          this.chunks.push(this.decodeQPBytes(encodedBytes));
          encodedBytes = [];
        }
        this.chunks.push(part);
        continue;
      }
      if (part.length === 3) {
        if (VALID_QP_REGEX.test(part)) {
          encodedBytes.push(part.substr(1));
        } else {
          if (encodedBytes.length) {
            this.chunks.push(this.decodeQPBytes(encodedBytes));
            encodedBytes = [];
          }
          this.chunks.push(part);
        }
        continue;
      }
      if (part.length > 3) {
        const firstThree = part.substr(0, 3);
        if (VALID_QP_REGEX.test(firstThree)) {
          encodedBytes.push(part.substr(1, 2));
          this.chunks.push(this.decodeQPBytes(encodedBytes));
          encodedBytes = [];
          part = part.substr(3);
          this.chunks.push(part);
        } else {
          if (encodedBytes.length) {
            this.chunks.push(this.decodeQPBytes(encodedBytes));
            encodedBytes = [];
          }
          this.chunks.push(part);
        }
      }
    }
    if (encodedBytes.length) {
      this.chunks.push(this.decodeQPBytes(encodedBytes));
    }
  }
  update(buffer) {
    let str = this.decoder.decode(buffer) + "\n";
    str = this.remainder + str;
    if (str.length < this.maxChunkSize) {
      this.remainder = str;
      return;
    }
    this.remainder = "";
    let partialEnding = str.match(PARTIAL_QP_ENDING_REGEX);
    if (partialEnding) {
      if (partialEnding.index === 0) {
        this.remainder = str;
        return;
      }
      this.remainder = str.substr(partialEnding.index);
      str = str.substr(0, partialEnding.index);
    }
    this.decodeChunks(str);
  }
  finalize() {
    if (this.remainder.length) {
      this.decodeChunks(this.remainder);
      this.remainder = "";
    }
    return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
  }
};

// node_modules/postal-mime/src/mime-node.js
var defaultDecoder = getDecoder();
var MimeNode = class {
  static {
    __name(this, "MimeNode");
  }
  constructor(options) {
    this.options = options || {};
    this.postalMime = this.options.postalMime;
    this.root = !!this.options.parentNode;
    this.childNodes = [];
    if (this.options.parentNode) {
      this.parentNode = this.options.parentNode;
      this.depth = this.parentNode.depth + 1;
      if (this.depth > this.options.maxNestingDepth) {
        throw new Error(`Maximum MIME nesting depth of ${this.options.maxNestingDepth} levels exceeded`);
      }
      this.options.parentNode.childNodes.push(this);
    } else {
      this.depth = 0;
    }
    this.state = "header";
    this.headerLines = [];
    this.headerSize = 0;
    const parentMultipartType = this.options.parentMultipartType || null;
    const defaultContentType = parentMultipartType === "digest" ? "message/rfc822" : "text/plain";
    this.contentType = {
      value: defaultContentType,
      default: true
    };
    this.contentTransferEncoding = {
      value: "8bit"
    };
    this.contentDisposition = {
      value: ""
    };
    this.headers = [];
    this.contentDecoder = false;
  }
  setupContentDecoder(transferEncoding) {
    if (/base64/i.test(transferEncoding)) {
      this.contentDecoder = new Base64Decoder();
    } else if (/quoted-printable/i.test(transferEncoding)) {
      this.contentDecoder = new QPDecoder({ decoder: getDecoder(this.contentType.parsed.params.charset) });
    } else {
      this.contentDecoder = new PassThroughDecoder();
    }
  }
  async finalize() {
    if (this.state === "finished") {
      return;
    }
    if (this.state === "header") {
      this.processHeaders();
    }
    let boundaries = this.postalMime.boundaries;
    for (let i = boundaries.length - 1; i >= 0; i--) {
      let boundary = boundaries[i];
      if (boundary.node === this) {
        boundaries.splice(i, 1);
        break;
      }
    }
    await this.finalizeChildNodes();
    this.content = this.contentDecoder ? await this.contentDecoder.finalize() : null;
    this.contentDecoder = false;
    this.state = "finished";
  }
  async finalizeChildNodes() {
    for (let childNode of this.childNodes) {
      await childNode.finalize();
    }
  }
  // Strip RFC 822 comments (parenthesized text) from structured header values
  stripComments(str) {
    let result = "";
    let depth = 0;
    let escaped = false;
    let inQuote = false;
    for (let i = 0; i < str.length; i++) {
      const chr = str.charAt(i);
      if (escaped) {
        if (depth === 0) {
          result += chr;
        }
        escaped = false;
        continue;
      }
      if (chr === "\\") {
        escaped = true;
        if (depth === 0) {
          result += chr;
        }
        continue;
      }
      if (chr === '"' && depth === 0) {
        inQuote = !inQuote;
        result += chr;
        continue;
      }
      if (!inQuote) {
        if (chr === "(") {
          depth++;
          continue;
        }
        if (chr === ")" && depth > 0) {
          depth--;
          continue;
        }
      }
      if (depth === 0) {
        result += chr;
      }
    }
    return result;
  }
  parseStructuredHeader(str) {
    str = this.stripComments(str);
    let response = {
      value: false,
      params: {}
    };
    let key = false;
    let value = "";
    let stage = "value";
    let quote = false;
    let escaped = false;
    let chr;
    for (let i = 0, len = str.length; i < len; i++) {
      chr = str.charAt(i);
      switch (stage) {
        case "key":
          if (chr === "=") {
            key = value.trim().toLowerCase();
            stage = "value";
            value = "";
            break;
          }
          value += chr;
          break;
        case "value":
          if (escaped) {
            value += chr;
          } else if (chr === "\\") {
            escaped = true;
            continue;
          } else if (quote && chr === quote) {
            quote = false;
          } else if (!quote && chr === '"') {
            quote = chr;
          } else if (!quote && chr === ";") {
            if (key === false) {
              response.value = value.trim();
            } else {
              response.params[key] = value.trim();
            }
            stage = "key";
            value = "";
          } else {
            value += chr;
          }
          escaped = false;
          break;
      }
    }
    value = value.trim();
    if (stage === "value") {
      if (key === false) {
        response.value = value;
      } else {
        response.params[key] = value;
      }
    } else if (value) {
      response.params[value.toLowerCase()] = "";
    }
    if (response.value) {
      response.value = response.value.toLowerCase();
    }
    decodeParameterValueContinuations(response);
    return response;
  }
  decodeFlowedText(str, delSp) {
    return str.split(/\r?\n/).reduce((previousValue, currentValue) => {
      if (previousValue.endsWith(" ") && previousValue !== "-- " && !previousValue.endsWith("\n-- ")) {
        if (delSp) {
          return previousValue.slice(0, -1) + currentValue;
        } else {
          return previousValue + currentValue;
        }
      } else {
        return previousValue + "\n" + currentValue;
      }
    }).replace(/^ /gm, "");
  }
  getTextContent() {
    if (!this.content) {
      return "";
    }
    let str = getDecoder(this.contentType.parsed.params.charset).decode(this.content);
    if (/^flowed$/i.test(this.contentType.parsed.params.format)) {
      str = this.decodeFlowedText(str, /^yes$/i.test(this.contentType.parsed.params.delsp));
    }
    return str;
  }
  processHeaders() {
    for (let i = this.headerLines.length - 1; i >= 0; i--) {
      let line = this.headerLines[i];
      if (i && /^\s/.test(line)) {
        this.headerLines[i - 1] += "\n" + line;
        this.headerLines.splice(i, 1);
      }
    }
    this.rawHeaderLines = [];
    for (let i = this.headerLines.length - 1; i >= 0; i--) {
      let rawLine = this.headerLines[i];
      let sep = rawLine.indexOf(":");
      let rawKey = sep < 0 ? rawLine.trim() : rawLine.substr(0, sep).trim();
      this.rawHeaderLines.push({
        key: rawKey.toLowerCase(),
        line: rawLine
      });
      let normalizedLine = rawLine.replace(/\s+/g, " ");
      sep = normalizedLine.indexOf(":");
      let key = sep < 0 ? normalizedLine.trim() : normalizedLine.substr(0, sep).trim();
      let value = sep < 0 ? "" : normalizedLine.substr(sep + 1).trim();
      this.headers.push({ key: key.toLowerCase(), originalKey: key, value });
      switch (key.toLowerCase()) {
        case "content-type":
          if (this.contentType.default) {
            this.contentType = { value, parsed: {} };
          }
          break;
        case "content-transfer-encoding":
          this.contentTransferEncoding = { value, parsed: {} };
          break;
        case "content-disposition":
          this.contentDisposition = { value, parsed: {} };
          break;
        case "content-id":
          this.contentId = value;
          break;
        case "content-description":
          this.contentDescription = value;
          break;
      }
    }
    this.contentType.parsed = this.parseStructuredHeader(this.contentType.value);
    this.contentType.multipart = /^multipart\//i.test(this.contentType.parsed.value) ? this.contentType.parsed.value.substr(this.contentType.parsed.value.indexOf("/") + 1) : false;
    if (this.contentType.multipart && this.contentType.parsed.params.boundary) {
      this.postalMime.boundaries.push({
        value: textEncoder.encode(this.contentType.parsed.params.boundary),
        node: this
      });
    }
    this.contentDisposition.parsed = this.parseStructuredHeader(this.contentDisposition.value);
    this.contentTransferEncoding.encoding = this.contentTransferEncoding.value.toLowerCase().split(/[^\w-]/).shift();
    this.setupContentDecoder(this.contentTransferEncoding.encoding);
  }
  feed(line) {
    switch (this.state) {
      case "header":
        if (!line.length) {
          this.state = "body";
          return this.processHeaders();
        }
        this.headerSize += line.length;
        if (this.headerSize > this.options.maxHeadersSize) {
          let error = new Error(`Maximum header size of ${this.options.maxHeadersSize} bytes exceeded`);
          throw error;
        }
        this.headerLines.push(defaultDecoder.decode(line));
        break;
      case "body": {
        this.contentDecoder.update(line);
      }
    }
  }
};

// node_modules/postal-mime/src/text-format.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// node_modules/postal-mime/src/html-entities.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var htmlEntities = {
  "&AElig": "\xC6",
  "&AElig;": "\xC6",
  "&AMP": "&",
  "&AMP;": "&",
  "&Aacute": "\xC1",
  "&Aacute;": "\xC1",
  "&Abreve;": "\u0102",
  "&Acirc": "\xC2",
  "&Acirc;": "\xC2",
  "&Acy;": "\u0410",
  "&Afr;": "\u{1D504}",
  "&Agrave": "\xC0",
  "&Agrave;": "\xC0",
  "&Alpha;": "\u0391",
  "&Amacr;": "\u0100",
  "&And;": "\u2A53",
  "&Aogon;": "\u0104",
  "&Aopf;": "\u{1D538}",
  "&ApplyFunction;": "\u2061",
  "&Aring": "\xC5",
  "&Aring;": "\xC5",
  "&Ascr;": "\u{1D49C}",
  "&Assign;": "\u2254",
  "&Atilde": "\xC3",
  "&Atilde;": "\xC3",
  "&Auml": "\xC4",
  "&Auml;": "\xC4",
  "&Backslash;": "\u2216",
  "&Barv;": "\u2AE7",
  "&Barwed;": "\u2306",
  "&Bcy;": "\u0411",
  "&Because;": "\u2235",
  "&Bernoullis;": "\u212C",
  "&Beta;": "\u0392",
  "&Bfr;": "\u{1D505}",
  "&Bopf;": "\u{1D539}",
  "&Breve;": "\u02D8",
  "&Bscr;": "\u212C",
  "&Bumpeq;": "\u224E",
  "&CHcy;": "\u0427",
  "&COPY": "\xA9",
  "&COPY;": "\xA9",
  "&Cacute;": "\u0106",
  "&Cap;": "\u22D2",
  "&CapitalDifferentialD;": "\u2145",
  "&Cayleys;": "\u212D",
  "&Ccaron;": "\u010C",
  "&Ccedil": "\xC7",
  "&Ccedil;": "\xC7",
  "&Ccirc;": "\u0108",
  "&Cconint;": "\u2230",
  "&Cdot;": "\u010A",
  "&Cedilla;": "\xB8",
  "&CenterDot;": "\xB7",
  "&Cfr;": "\u212D",
  "&Chi;": "\u03A7",
  "&CircleDot;": "\u2299",
  "&CircleMinus;": "\u2296",
  "&CirclePlus;": "\u2295",
  "&CircleTimes;": "\u2297",
  "&ClockwiseContourIntegral;": "\u2232",
  "&CloseCurlyDoubleQuote;": "\u201D",
  "&CloseCurlyQuote;": "\u2019",
  "&Colon;": "\u2237",
  "&Colone;": "\u2A74",
  "&Congruent;": "\u2261",
  "&Conint;": "\u222F",
  "&ContourIntegral;": "\u222E",
  "&Copf;": "\u2102",
  "&Coproduct;": "\u2210",
  "&CounterClockwiseContourIntegral;": "\u2233",
  "&Cross;": "\u2A2F",
  "&Cscr;": "\u{1D49E}",
  "&Cup;": "\u22D3",
  "&CupCap;": "\u224D",
  "&DD;": "\u2145",
  "&DDotrahd;": "\u2911",
  "&DJcy;": "\u0402",
  "&DScy;": "\u0405",
  "&DZcy;": "\u040F",
  "&Dagger;": "\u2021",
  "&Darr;": "\u21A1",
  "&Dashv;": "\u2AE4",
  "&Dcaron;": "\u010E",
  "&Dcy;": "\u0414",
  "&Del;": "\u2207",
  "&Delta;": "\u0394",
  "&Dfr;": "\u{1D507}",
  "&DiacriticalAcute;": "\xB4",
  "&DiacriticalDot;": "\u02D9",
  "&DiacriticalDoubleAcute;": "\u02DD",
  "&DiacriticalGrave;": "`",
  "&DiacriticalTilde;": "\u02DC",
  "&Diamond;": "\u22C4",
  "&DifferentialD;": "\u2146",
  "&Dopf;": "\u{1D53B}",
  "&Dot;": "\xA8",
  "&DotDot;": "\u20DC",
  "&DotEqual;": "\u2250",
  "&DoubleContourIntegral;": "\u222F",
  "&DoubleDot;": "\xA8",
  "&DoubleDownArrow;": "\u21D3",
  "&DoubleLeftArrow;": "\u21D0",
  "&DoubleLeftRightArrow;": "\u21D4",
  "&DoubleLeftTee;": "\u2AE4",
  "&DoubleLongLeftArrow;": "\u27F8",
  "&DoubleLongLeftRightArrow;": "\u27FA",
  "&DoubleLongRightArrow;": "\u27F9",
  "&DoubleRightArrow;": "\u21D2",
  "&DoubleRightTee;": "\u22A8",
  "&DoubleUpArrow;": "\u21D1",
  "&DoubleUpDownArrow;": "\u21D5",
  "&DoubleVerticalBar;": "\u2225",
  "&DownArrow;": "\u2193",
  "&DownArrowBar;": "\u2913",
  "&DownArrowUpArrow;": "\u21F5",
  "&DownBreve;": "\u0311",
  "&DownLeftRightVector;": "\u2950",
  "&DownLeftTeeVector;": "\u295E",
  "&DownLeftVector;": "\u21BD",
  "&DownLeftVectorBar;": "\u2956",
  "&DownRightTeeVector;": "\u295F",
  "&DownRightVector;": "\u21C1",
  "&DownRightVectorBar;": "\u2957",
  "&DownTee;": "\u22A4",
  "&DownTeeArrow;": "\u21A7",
  "&Downarrow;": "\u21D3",
  "&Dscr;": "\u{1D49F}",
  "&Dstrok;": "\u0110",
  "&ENG;": "\u014A",
  "&ETH": "\xD0",
  "&ETH;": "\xD0",
  "&Eacute": "\xC9",
  "&Eacute;": "\xC9",
  "&Ecaron;": "\u011A",
  "&Ecirc": "\xCA",
  "&Ecirc;": "\xCA",
  "&Ecy;": "\u042D",
  "&Edot;": "\u0116",
  "&Efr;": "\u{1D508}",
  "&Egrave": "\xC8",
  "&Egrave;": "\xC8",
  "&Element;": "\u2208",
  "&Emacr;": "\u0112",
  "&EmptySmallSquare;": "\u25FB",
  "&EmptyVerySmallSquare;": "\u25AB",
  "&Eogon;": "\u0118",
  "&Eopf;": "\u{1D53C}",
  "&Epsilon;": "\u0395",
  "&Equal;": "\u2A75",
  "&EqualTilde;": "\u2242",
  "&Equilibrium;": "\u21CC",
  "&Escr;": "\u2130",
  "&Esim;": "\u2A73",
  "&Eta;": "\u0397",
  "&Euml": "\xCB",
  "&Euml;": "\xCB",
  "&Exists;": "\u2203",
  "&ExponentialE;": "\u2147",
  "&Fcy;": "\u0424",
  "&Ffr;": "\u{1D509}",
  "&FilledSmallSquare;": "\u25FC",
  "&FilledVerySmallSquare;": "\u25AA",
  "&Fopf;": "\u{1D53D}",
  "&ForAll;": "\u2200",
  "&Fouriertrf;": "\u2131",
  "&Fscr;": "\u2131",
  "&GJcy;": "\u0403",
  "&GT": ">",
  "&GT;": ">",
  "&Gamma;": "\u0393",
  "&Gammad;": "\u03DC",
  "&Gbreve;": "\u011E",
  "&Gcedil;": "\u0122",
  "&Gcirc;": "\u011C",
  "&Gcy;": "\u0413",
  "&Gdot;": "\u0120",
  "&Gfr;": "\u{1D50A}",
  "&Gg;": "\u22D9",
  "&Gopf;": "\u{1D53E}",
  "&GreaterEqual;": "\u2265",
  "&GreaterEqualLess;": "\u22DB",
  "&GreaterFullEqual;": "\u2267",
  "&GreaterGreater;": "\u2AA2",
  "&GreaterLess;": "\u2277",
  "&GreaterSlantEqual;": "\u2A7E",
  "&GreaterTilde;": "\u2273",
  "&Gscr;": "\u{1D4A2}",
  "&Gt;": "\u226B",
  "&HARDcy;": "\u042A",
  "&Hacek;": "\u02C7",
  "&Hat;": "^",
  "&Hcirc;": "\u0124",
  "&Hfr;": "\u210C",
  "&HilbertSpace;": "\u210B",
  "&Hopf;": "\u210D",
  "&HorizontalLine;": "\u2500",
  "&Hscr;": "\u210B",
  "&Hstrok;": "\u0126",
  "&HumpDownHump;": "\u224E",
  "&HumpEqual;": "\u224F",
  "&IEcy;": "\u0415",
  "&IJlig;": "\u0132",
  "&IOcy;": "\u0401",
  "&Iacute": "\xCD",
  "&Iacute;": "\xCD",
  "&Icirc": "\xCE",
  "&Icirc;": "\xCE",
  "&Icy;": "\u0418",
  "&Idot;": "\u0130",
  "&Ifr;": "\u2111",
  "&Igrave": "\xCC",
  "&Igrave;": "\xCC",
  "&Im;": "\u2111",
  "&Imacr;": "\u012A",
  "&ImaginaryI;": "\u2148",
  "&Implies;": "\u21D2",
  "&Int;": "\u222C",
  "&Integral;": "\u222B",
  "&Intersection;": "\u22C2",
  "&InvisibleComma;": "\u2063",
  "&InvisibleTimes;": "\u2062",
  "&Iogon;": "\u012E",
  "&Iopf;": "\u{1D540}",
  "&Iota;": "\u0399",
  "&Iscr;": "\u2110",
  "&Itilde;": "\u0128",
  "&Iukcy;": "\u0406",
  "&Iuml": "\xCF",
  "&Iuml;": "\xCF",
  "&Jcirc;": "\u0134",
  "&Jcy;": "\u0419",
  "&Jfr;": "\u{1D50D}",
  "&Jopf;": "\u{1D541}",
  "&Jscr;": "\u{1D4A5}",
  "&Jsercy;": "\u0408",
  "&Jukcy;": "\u0404",
  "&KHcy;": "\u0425",
  "&KJcy;": "\u040C",
  "&Kappa;": "\u039A",
  "&Kcedil;": "\u0136",
  "&Kcy;": "\u041A",
  "&Kfr;": "\u{1D50E}",
  "&Kopf;": "\u{1D542}",
  "&Kscr;": "\u{1D4A6}",
  "&LJcy;": "\u0409",
  "&LT": "<",
  "&LT;": "<",
  "&Lacute;": "\u0139",
  "&Lambda;": "\u039B",
  "&Lang;": "\u27EA",
  "&Laplacetrf;": "\u2112",
  "&Larr;": "\u219E",
  "&Lcaron;": "\u013D",
  "&Lcedil;": "\u013B",
  "&Lcy;": "\u041B",
  "&LeftAngleBracket;": "\u27E8",
  "&LeftArrow;": "\u2190",
  "&LeftArrowBar;": "\u21E4",
  "&LeftArrowRightArrow;": "\u21C6",
  "&LeftCeiling;": "\u2308",
  "&LeftDoubleBracket;": "\u27E6",
  "&LeftDownTeeVector;": "\u2961",
  "&LeftDownVector;": "\u21C3",
  "&LeftDownVectorBar;": "\u2959",
  "&LeftFloor;": "\u230A",
  "&LeftRightArrow;": "\u2194",
  "&LeftRightVector;": "\u294E",
  "&LeftTee;": "\u22A3",
  "&LeftTeeArrow;": "\u21A4",
  "&LeftTeeVector;": "\u295A",
  "&LeftTriangle;": "\u22B2",
  "&LeftTriangleBar;": "\u29CF",
  "&LeftTriangleEqual;": "\u22B4",
  "&LeftUpDownVector;": "\u2951",
  "&LeftUpTeeVector;": "\u2960",
  "&LeftUpVector;": "\u21BF",
  "&LeftUpVectorBar;": "\u2958",
  "&LeftVector;": "\u21BC",
  "&LeftVectorBar;": "\u2952",
  "&Leftarrow;": "\u21D0",
  "&Leftrightarrow;": "\u21D4",
  "&LessEqualGreater;": "\u22DA",
  "&LessFullEqual;": "\u2266",
  "&LessGreater;": "\u2276",
  "&LessLess;": "\u2AA1",
  "&LessSlantEqual;": "\u2A7D",
  "&LessTilde;": "\u2272",
  "&Lfr;": "\u{1D50F}",
  "&Ll;": "\u22D8",
  "&Lleftarrow;": "\u21DA",
  "&Lmidot;": "\u013F",
  "&LongLeftArrow;": "\u27F5",
  "&LongLeftRightArrow;": "\u27F7",
  "&LongRightArrow;": "\u27F6",
  "&Longleftarrow;": "\u27F8",
  "&Longleftrightarrow;": "\u27FA",
  "&Longrightarrow;": "\u27F9",
  "&Lopf;": "\u{1D543}",
  "&LowerLeftArrow;": "\u2199",
  "&LowerRightArrow;": "\u2198",
  "&Lscr;": "\u2112",
  "&Lsh;": "\u21B0",
  "&Lstrok;": "\u0141",
  "&Lt;": "\u226A",
  "&Map;": "\u2905",
  "&Mcy;": "\u041C",
  "&MediumSpace;": "\u205F",
  "&Mellintrf;": "\u2133",
  "&Mfr;": "\u{1D510}",
  "&MinusPlus;": "\u2213",
  "&Mopf;": "\u{1D544}",
  "&Mscr;": "\u2133",
  "&Mu;": "\u039C",
  "&NJcy;": "\u040A",
  "&Nacute;": "\u0143",
  "&Ncaron;": "\u0147",
  "&Ncedil;": "\u0145",
  "&Ncy;": "\u041D",
  "&NegativeMediumSpace;": "\u200B",
  "&NegativeThickSpace;": "\u200B",
  "&NegativeThinSpace;": "\u200B",
  "&NegativeVeryThinSpace;": "\u200B",
  "&NestedGreaterGreater;": "\u226B",
  "&NestedLessLess;": "\u226A",
  "&NewLine;": "\n",
  "&Nfr;": "\u{1D511}",
  "&NoBreak;": "\u2060",
  "&NonBreakingSpace;": "\xA0",
  "&Nopf;": "\u2115",
  "&Not;": "\u2AEC",
  "&NotCongruent;": "\u2262",
  "&NotCupCap;": "\u226D",
  "&NotDoubleVerticalBar;": "\u2226",
  "&NotElement;": "\u2209",
  "&NotEqual;": "\u2260",
  "&NotEqualTilde;": "\u2242\u0338",
  "&NotExists;": "\u2204",
  "&NotGreater;": "\u226F",
  "&NotGreaterEqual;": "\u2271",
  "&NotGreaterFullEqual;": "\u2267\u0338",
  "&NotGreaterGreater;": "\u226B\u0338",
  "&NotGreaterLess;": "\u2279",
  "&NotGreaterSlantEqual;": "\u2A7E\u0338",
  "&NotGreaterTilde;": "\u2275",
  "&NotHumpDownHump;": "\u224E\u0338",
  "&NotHumpEqual;": "\u224F\u0338",
  "&NotLeftTriangle;": "\u22EA",
  "&NotLeftTriangleBar;": "\u29CF\u0338",
  "&NotLeftTriangleEqual;": "\u22EC",
  "&NotLess;": "\u226E",
  "&NotLessEqual;": "\u2270",
  "&NotLessGreater;": "\u2278",
  "&NotLessLess;": "\u226A\u0338",
  "&NotLessSlantEqual;": "\u2A7D\u0338",
  "&NotLessTilde;": "\u2274",
  "&NotNestedGreaterGreater;": "\u2AA2\u0338",
  "&NotNestedLessLess;": "\u2AA1\u0338",
  "&NotPrecedes;": "\u2280",
  "&NotPrecedesEqual;": "\u2AAF\u0338",
  "&NotPrecedesSlantEqual;": "\u22E0",
  "&NotReverseElement;": "\u220C",
  "&NotRightTriangle;": "\u22EB",
  "&NotRightTriangleBar;": "\u29D0\u0338",
  "&NotRightTriangleEqual;": "\u22ED",
  "&NotSquareSubset;": "\u228F\u0338",
  "&NotSquareSubsetEqual;": "\u22E2",
  "&NotSquareSuperset;": "\u2290\u0338",
  "&NotSquareSupersetEqual;": "\u22E3",
  "&NotSubset;": "\u2282\u20D2",
  "&NotSubsetEqual;": "\u2288",
  "&NotSucceeds;": "\u2281",
  "&NotSucceedsEqual;": "\u2AB0\u0338",
  "&NotSucceedsSlantEqual;": "\u22E1",
  "&NotSucceedsTilde;": "\u227F\u0338",
  "&NotSuperset;": "\u2283\u20D2",
  "&NotSupersetEqual;": "\u2289",
  "&NotTilde;": "\u2241",
  "&NotTildeEqual;": "\u2244",
  "&NotTildeFullEqual;": "\u2247",
  "&NotTildeTilde;": "\u2249",
  "&NotVerticalBar;": "\u2224",
  "&Nscr;": "\u{1D4A9}",
  "&Ntilde": "\xD1",
  "&Ntilde;": "\xD1",
  "&Nu;": "\u039D",
  "&OElig;": "\u0152",
  "&Oacute": "\xD3",
  "&Oacute;": "\xD3",
  "&Ocirc": "\xD4",
  "&Ocirc;": "\xD4",
  "&Ocy;": "\u041E",
  "&Odblac;": "\u0150",
  "&Ofr;": "\u{1D512}",
  "&Ograve": "\xD2",
  "&Ograve;": "\xD2",
  "&Omacr;": "\u014C",
  "&Omega;": "\u03A9",
  "&Omicron;": "\u039F",
  "&Oopf;": "\u{1D546}",
  "&OpenCurlyDoubleQuote;": "\u201C",
  "&OpenCurlyQuote;": "\u2018",
  "&Or;": "\u2A54",
  "&Oscr;": "\u{1D4AA}",
  "&Oslash": "\xD8",
  "&Oslash;": "\xD8",
  "&Otilde": "\xD5",
  "&Otilde;": "\xD5",
  "&Otimes;": "\u2A37",
  "&Ouml": "\xD6",
  "&Ouml;": "\xD6",
  "&OverBar;": "\u203E",
  "&OverBrace;": "\u23DE",
  "&OverBracket;": "\u23B4",
  "&OverParenthesis;": "\u23DC",
  "&PartialD;": "\u2202",
  "&Pcy;": "\u041F",
  "&Pfr;": "\u{1D513}",
  "&Phi;": "\u03A6",
  "&Pi;": "\u03A0",
  "&PlusMinus;": "\xB1",
  "&Poincareplane;": "\u210C",
  "&Popf;": "\u2119",
  "&Pr;": "\u2ABB",
  "&Precedes;": "\u227A",
  "&PrecedesEqual;": "\u2AAF",
  "&PrecedesSlantEqual;": "\u227C",
  "&PrecedesTilde;": "\u227E",
  "&Prime;": "\u2033",
  "&Product;": "\u220F",
  "&Proportion;": "\u2237",
  "&Proportional;": "\u221D",
  "&Pscr;": "\u{1D4AB}",
  "&Psi;": "\u03A8",
  "&QUOT": '"',
  "&QUOT;": '"',
  "&Qfr;": "\u{1D514}",
  "&Qopf;": "\u211A",
  "&Qscr;": "\u{1D4AC}",
  "&RBarr;": "\u2910",
  "&REG": "\xAE",
  "&REG;": "\xAE",
  "&Racute;": "\u0154",
  "&Rang;": "\u27EB",
  "&Rarr;": "\u21A0",
  "&Rarrtl;": "\u2916",
  "&Rcaron;": "\u0158",
  "&Rcedil;": "\u0156",
  "&Rcy;": "\u0420",
  "&Re;": "\u211C",
  "&ReverseElement;": "\u220B",
  "&ReverseEquilibrium;": "\u21CB",
  "&ReverseUpEquilibrium;": "\u296F",
  "&Rfr;": "\u211C",
  "&Rho;": "\u03A1",
  "&RightAngleBracket;": "\u27E9",
  "&RightArrow;": "\u2192",
  "&RightArrowBar;": "\u21E5",
  "&RightArrowLeftArrow;": "\u21C4",
  "&RightCeiling;": "\u2309",
  "&RightDoubleBracket;": "\u27E7",
  "&RightDownTeeVector;": "\u295D",
  "&RightDownVector;": "\u21C2",
  "&RightDownVectorBar;": "\u2955",
  "&RightFloor;": "\u230B",
  "&RightTee;": "\u22A2",
  "&RightTeeArrow;": "\u21A6",
  "&RightTeeVector;": "\u295B",
  "&RightTriangle;": "\u22B3",
  "&RightTriangleBar;": "\u29D0",
  "&RightTriangleEqual;": "\u22B5",
  "&RightUpDownVector;": "\u294F",
  "&RightUpTeeVector;": "\u295C",
  "&RightUpVector;": "\u21BE",
  "&RightUpVectorBar;": "\u2954",
  "&RightVector;": "\u21C0",
  "&RightVectorBar;": "\u2953",
  "&Rightarrow;": "\u21D2",
  "&Ropf;": "\u211D",
  "&RoundImplies;": "\u2970",
  "&Rrightarrow;": "\u21DB",
  "&Rscr;": "\u211B",
  "&Rsh;": "\u21B1",
  "&RuleDelayed;": "\u29F4",
  "&SHCHcy;": "\u0429",
  "&SHcy;": "\u0428",
  "&SOFTcy;": "\u042C",
  "&Sacute;": "\u015A",
  "&Sc;": "\u2ABC",
  "&Scaron;": "\u0160",
  "&Scedil;": "\u015E",
  "&Scirc;": "\u015C",
  "&Scy;": "\u0421",
  "&Sfr;": "\u{1D516}",
  "&ShortDownArrow;": "\u2193",
  "&ShortLeftArrow;": "\u2190",
  "&ShortRightArrow;": "\u2192",
  "&ShortUpArrow;": "\u2191",
  "&Sigma;": "\u03A3",
  "&SmallCircle;": "\u2218",
  "&Sopf;": "\u{1D54A}",
  "&Sqrt;": "\u221A",
  "&Square;": "\u25A1",
  "&SquareIntersection;": "\u2293",
  "&SquareSubset;": "\u228F",
  "&SquareSubsetEqual;": "\u2291",
  "&SquareSuperset;": "\u2290",
  "&SquareSupersetEqual;": "\u2292",
  "&SquareUnion;": "\u2294",
  "&Sscr;": "\u{1D4AE}",
  "&Star;": "\u22C6",
  "&Sub;": "\u22D0",
  "&Subset;": "\u22D0",
  "&SubsetEqual;": "\u2286",
  "&Succeeds;": "\u227B",
  "&SucceedsEqual;": "\u2AB0",
  "&SucceedsSlantEqual;": "\u227D",
  "&SucceedsTilde;": "\u227F",
  "&SuchThat;": "\u220B",
  "&Sum;": "\u2211",
  "&Sup;": "\u22D1",
  "&Superset;": "\u2283",
  "&SupersetEqual;": "\u2287",
  "&Supset;": "\u22D1",
  "&THORN": "\xDE",
  "&THORN;": "\xDE",
  "&TRADE;": "\u2122",
  "&TSHcy;": "\u040B",
  "&TScy;": "\u0426",
  "&Tab;": "	",
  "&Tau;": "\u03A4",
  "&Tcaron;": "\u0164",
  "&Tcedil;": "\u0162",
  "&Tcy;": "\u0422",
  "&Tfr;": "\u{1D517}",
  "&Therefore;": "\u2234",
  "&Theta;": "\u0398",
  "&ThickSpace;": "\u205F\u200A",
  "&ThinSpace;": "\u2009",
  "&Tilde;": "\u223C",
  "&TildeEqual;": "\u2243",
  "&TildeFullEqual;": "\u2245",
  "&TildeTilde;": "\u2248",
  "&Topf;": "\u{1D54B}",
  "&TripleDot;": "\u20DB",
  "&Tscr;": "\u{1D4AF}",
  "&Tstrok;": "\u0166",
  "&Uacute": "\xDA",
  "&Uacute;": "\xDA",
  "&Uarr;": "\u219F",
  "&Uarrocir;": "\u2949",
  "&Ubrcy;": "\u040E",
  "&Ubreve;": "\u016C",
  "&Ucirc": "\xDB",
  "&Ucirc;": "\xDB",
  "&Ucy;": "\u0423",
  "&Udblac;": "\u0170",
  "&Ufr;": "\u{1D518}",
  "&Ugrave": "\xD9",
  "&Ugrave;": "\xD9",
  "&Umacr;": "\u016A",
  "&UnderBar;": "_",
  "&UnderBrace;": "\u23DF",
  "&UnderBracket;": "\u23B5",
  "&UnderParenthesis;": "\u23DD",
  "&Union;": "\u22C3",
  "&UnionPlus;": "\u228E",
  "&Uogon;": "\u0172",
  "&Uopf;": "\u{1D54C}",
  "&UpArrow;": "\u2191",
  "&UpArrowBar;": "\u2912",
  "&UpArrowDownArrow;": "\u21C5",
  "&UpDownArrow;": "\u2195",
  "&UpEquilibrium;": "\u296E",
  "&UpTee;": "\u22A5",
  "&UpTeeArrow;": "\u21A5",
  "&Uparrow;": "\u21D1",
  "&Updownarrow;": "\u21D5",
  "&UpperLeftArrow;": "\u2196",
  "&UpperRightArrow;": "\u2197",
  "&Upsi;": "\u03D2",
  "&Upsilon;": "\u03A5",
  "&Uring;": "\u016E",
  "&Uscr;": "\u{1D4B0}",
  "&Utilde;": "\u0168",
  "&Uuml": "\xDC",
  "&Uuml;": "\xDC",
  "&VDash;": "\u22AB",
  "&Vbar;": "\u2AEB",
  "&Vcy;": "\u0412",
  "&Vdash;": "\u22A9",
  "&Vdashl;": "\u2AE6",
  "&Vee;": "\u22C1",
  "&Verbar;": "\u2016",
  "&Vert;": "\u2016",
  "&VerticalBar;": "\u2223",
  "&VerticalLine;": "|",
  "&VerticalSeparator;": "\u2758",
  "&VerticalTilde;": "\u2240",
  "&VeryThinSpace;": "\u200A",
  "&Vfr;": "\u{1D519}",
  "&Vopf;": "\u{1D54D}",
  "&Vscr;": "\u{1D4B1}",
  "&Vvdash;": "\u22AA",
  "&Wcirc;": "\u0174",
  "&Wedge;": "\u22C0",
  "&Wfr;": "\u{1D51A}",
  "&Wopf;": "\u{1D54E}",
  "&Wscr;": "\u{1D4B2}",
  "&Xfr;": "\u{1D51B}",
  "&Xi;": "\u039E",
  "&Xopf;": "\u{1D54F}",
  "&Xscr;": "\u{1D4B3}",
  "&YAcy;": "\u042F",
  "&YIcy;": "\u0407",
  "&YUcy;": "\u042E",
  "&Yacute": "\xDD",
  "&Yacute;": "\xDD",
  "&Ycirc;": "\u0176",
  "&Ycy;": "\u042B",
  "&Yfr;": "\u{1D51C}",
  "&Yopf;": "\u{1D550}",
  "&Yscr;": "\u{1D4B4}",
  "&Yuml;": "\u0178",
  "&ZHcy;": "\u0416",
  "&Zacute;": "\u0179",
  "&Zcaron;": "\u017D",
  "&Zcy;": "\u0417",
  "&Zdot;": "\u017B",
  "&ZeroWidthSpace;": "\u200B",
  "&Zeta;": "\u0396",
  "&Zfr;": "\u2128",
  "&Zopf;": "\u2124",
  "&Zscr;": "\u{1D4B5}",
  "&aacute": "\xE1",
  "&aacute;": "\xE1",
  "&abreve;": "\u0103",
  "&ac;": "\u223E",
  "&acE;": "\u223E\u0333",
  "&acd;": "\u223F",
  "&acirc": "\xE2",
  "&acirc;": "\xE2",
  "&acute": "\xB4",
  "&acute;": "\xB4",
  "&acy;": "\u0430",
  "&aelig": "\xE6",
  "&aelig;": "\xE6",
  "&af;": "\u2061",
  "&afr;": "\u{1D51E}",
  "&agrave": "\xE0",
  "&agrave;": "\xE0",
  "&alefsym;": "\u2135",
  "&aleph;": "\u2135",
  "&alpha;": "\u03B1",
  "&amacr;": "\u0101",
  "&amalg;": "\u2A3F",
  "&amp": "&",
  "&amp;": "&",
  "&and;": "\u2227",
  "&andand;": "\u2A55",
  "&andd;": "\u2A5C",
  "&andslope;": "\u2A58",
  "&andv;": "\u2A5A",
  "&ang;": "\u2220",
  "&ange;": "\u29A4",
  "&angle;": "\u2220",
  "&angmsd;": "\u2221",
  "&angmsdaa;": "\u29A8",
  "&angmsdab;": "\u29A9",
  "&angmsdac;": "\u29AA",
  "&angmsdad;": "\u29AB",
  "&angmsdae;": "\u29AC",
  "&angmsdaf;": "\u29AD",
  "&angmsdag;": "\u29AE",
  "&angmsdah;": "\u29AF",
  "&angrt;": "\u221F",
  "&angrtvb;": "\u22BE",
  "&angrtvbd;": "\u299D",
  "&angsph;": "\u2222",
  "&angst;": "\xC5",
  "&angzarr;": "\u237C",
  "&aogon;": "\u0105",
  "&aopf;": "\u{1D552}",
  "&ap;": "\u2248",
  "&apE;": "\u2A70",
  "&apacir;": "\u2A6F",
  "&ape;": "\u224A",
  "&apid;": "\u224B",
  "&apos;": "'",
  "&approx;": "\u2248",
  "&approxeq;": "\u224A",
  "&aring": "\xE5",
  "&aring;": "\xE5",
  "&ascr;": "\u{1D4B6}",
  "&ast;": "*",
  "&asymp;": "\u2248",
  "&asympeq;": "\u224D",
  "&atilde": "\xE3",
  "&atilde;": "\xE3",
  "&auml": "\xE4",
  "&auml;": "\xE4",
  "&awconint;": "\u2233",
  "&awint;": "\u2A11",
  "&bNot;": "\u2AED",
  "&backcong;": "\u224C",
  "&backepsilon;": "\u03F6",
  "&backprime;": "\u2035",
  "&backsim;": "\u223D",
  "&backsimeq;": "\u22CD",
  "&barvee;": "\u22BD",
  "&barwed;": "\u2305",
  "&barwedge;": "\u2305",
  "&bbrk;": "\u23B5",
  "&bbrktbrk;": "\u23B6",
  "&bcong;": "\u224C",
  "&bcy;": "\u0431",
  "&bdquo;": "\u201E",
  "&becaus;": "\u2235",
  "&because;": "\u2235",
  "&bemptyv;": "\u29B0",
  "&bepsi;": "\u03F6",
  "&bernou;": "\u212C",
  "&beta;": "\u03B2",
  "&beth;": "\u2136",
  "&between;": "\u226C",
  "&bfr;": "\u{1D51F}",
  "&bigcap;": "\u22C2",
  "&bigcirc;": "\u25EF",
  "&bigcup;": "\u22C3",
  "&bigodot;": "\u2A00",
  "&bigoplus;": "\u2A01",
  "&bigotimes;": "\u2A02",
  "&bigsqcup;": "\u2A06",
  "&bigstar;": "\u2605",
  "&bigtriangledown;": "\u25BD",
  "&bigtriangleup;": "\u25B3",
  "&biguplus;": "\u2A04",
  "&bigvee;": "\u22C1",
  "&bigwedge;": "\u22C0",
  "&bkarow;": "\u290D",
  "&blacklozenge;": "\u29EB",
  "&blacksquare;": "\u25AA",
  "&blacktriangle;": "\u25B4",
  "&blacktriangledown;": "\u25BE",
  "&blacktriangleleft;": "\u25C2",
  "&blacktriangleright;": "\u25B8",
  "&blank;": "\u2423",
  "&blk12;": "\u2592",
  "&blk14;": "\u2591",
  "&blk34;": "\u2593",
  "&block;": "\u2588",
  "&bne;": "=\u20E5",
  "&bnequiv;": "\u2261\u20E5",
  "&bnot;": "\u2310",
  "&bopf;": "\u{1D553}",
  "&bot;": "\u22A5",
  "&bottom;": "\u22A5",
  "&bowtie;": "\u22C8",
  "&boxDL;": "\u2557",
  "&boxDR;": "\u2554",
  "&boxDl;": "\u2556",
  "&boxDr;": "\u2553",
  "&boxH;": "\u2550",
  "&boxHD;": "\u2566",
  "&boxHU;": "\u2569",
  "&boxHd;": "\u2564",
  "&boxHu;": "\u2567",
  "&boxUL;": "\u255D",
  "&boxUR;": "\u255A",
  "&boxUl;": "\u255C",
  "&boxUr;": "\u2559",
  "&boxV;": "\u2551",
  "&boxVH;": "\u256C",
  "&boxVL;": "\u2563",
  "&boxVR;": "\u2560",
  "&boxVh;": "\u256B",
  "&boxVl;": "\u2562",
  "&boxVr;": "\u255F",
  "&boxbox;": "\u29C9",
  "&boxdL;": "\u2555",
  "&boxdR;": "\u2552",
  "&boxdl;": "\u2510",
  "&boxdr;": "\u250C",
  "&boxh;": "\u2500",
  "&boxhD;": "\u2565",
  "&boxhU;": "\u2568",
  "&boxhd;": "\u252C",
  "&boxhu;": "\u2534",
  "&boxminus;": "\u229F",
  "&boxplus;": "\u229E",
  "&boxtimes;": "\u22A0",
  "&boxuL;": "\u255B",
  "&boxuR;": "\u2558",
  "&boxul;": "\u2518",
  "&boxur;": "\u2514",
  "&boxv;": "\u2502",
  "&boxvH;": "\u256A",
  "&boxvL;": "\u2561",
  "&boxvR;": "\u255E",
  "&boxvh;": "\u253C",
  "&boxvl;": "\u2524",
  "&boxvr;": "\u251C",
  "&bprime;": "\u2035",
  "&breve;": "\u02D8",
  "&brvbar": "\xA6",
  "&brvbar;": "\xA6",
  "&bscr;": "\u{1D4B7}",
  "&bsemi;": "\u204F",
  "&bsim;": "\u223D",
  "&bsime;": "\u22CD",
  "&bsol;": "\\",
  "&bsolb;": "\u29C5",
  "&bsolhsub;": "\u27C8",
  "&bull;": "\u2022",
  "&bullet;": "\u2022",
  "&bump;": "\u224E",
  "&bumpE;": "\u2AAE",
  "&bumpe;": "\u224F",
  "&bumpeq;": "\u224F",
  "&cacute;": "\u0107",
  "&cap;": "\u2229",
  "&capand;": "\u2A44",
  "&capbrcup;": "\u2A49",
  "&capcap;": "\u2A4B",
  "&capcup;": "\u2A47",
  "&capdot;": "\u2A40",
  "&caps;": "\u2229\uFE00",
  "&caret;": "\u2041",
  "&caron;": "\u02C7",
  "&ccaps;": "\u2A4D",
  "&ccaron;": "\u010D",
  "&ccedil": "\xE7",
  "&ccedil;": "\xE7",
  "&ccirc;": "\u0109",
  "&ccups;": "\u2A4C",
  "&ccupssm;": "\u2A50",
  "&cdot;": "\u010B",
  "&cedil": "\xB8",
  "&cedil;": "\xB8",
  "&cemptyv;": "\u29B2",
  "&cent": "\xA2",
  "&cent;": "\xA2",
  "&centerdot;": "\xB7",
  "&cfr;": "\u{1D520}",
  "&chcy;": "\u0447",
  "&check;": "\u2713",
  "&checkmark;": "\u2713",
  "&chi;": "\u03C7",
  "&cir;": "\u25CB",
  "&cirE;": "\u29C3",
  "&circ;": "\u02C6",
  "&circeq;": "\u2257",
  "&circlearrowleft;": "\u21BA",
  "&circlearrowright;": "\u21BB",
  "&circledR;": "\xAE",
  "&circledS;": "\u24C8",
  "&circledast;": "\u229B",
  "&circledcirc;": "\u229A",
  "&circleddash;": "\u229D",
  "&cire;": "\u2257",
  "&cirfnint;": "\u2A10",
  "&cirmid;": "\u2AEF",
  "&cirscir;": "\u29C2",
  "&clubs;": "\u2663",
  "&clubsuit;": "\u2663",
  "&colon;": ":",
  "&colone;": "\u2254",
  "&coloneq;": "\u2254",
  "&comma;": ",",
  "&commat;": "@",
  "&comp;": "\u2201",
  "&compfn;": "\u2218",
  "&complement;": "\u2201",
  "&complexes;": "\u2102",
  "&cong;": "\u2245",
  "&congdot;": "\u2A6D",
  "&conint;": "\u222E",
  "&copf;": "\u{1D554}",
  "&coprod;": "\u2210",
  "&copy": "\xA9",
  "&copy;": "\xA9",
  "&copysr;": "\u2117",
  "&crarr;": "\u21B5",
  "&cross;": "\u2717",
  "&cscr;": "\u{1D4B8}",
  "&csub;": "\u2ACF",
  "&csube;": "\u2AD1",
  "&csup;": "\u2AD0",
  "&csupe;": "\u2AD2",
  "&ctdot;": "\u22EF",
  "&cudarrl;": "\u2938",
  "&cudarrr;": "\u2935",
  "&cuepr;": "\u22DE",
  "&cuesc;": "\u22DF",
  "&cularr;": "\u21B6",
  "&cularrp;": "\u293D",
  "&cup;": "\u222A",
  "&cupbrcap;": "\u2A48",
  "&cupcap;": "\u2A46",
  "&cupcup;": "\u2A4A",
  "&cupdot;": "\u228D",
  "&cupor;": "\u2A45",
  "&cups;": "\u222A\uFE00",
  "&curarr;": "\u21B7",
  "&curarrm;": "\u293C",
  "&curlyeqprec;": "\u22DE",
  "&curlyeqsucc;": "\u22DF",
  "&curlyvee;": "\u22CE",
  "&curlywedge;": "\u22CF",
  "&curren": "\xA4",
  "&curren;": "\xA4",
  "&curvearrowleft;": "\u21B6",
  "&curvearrowright;": "\u21B7",
  "&cuvee;": "\u22CE",
  "&cuwed;": "\u22CF",
  "&cwconint;": "\u2232",
  "&cwint;": "\u2231",
  "&cylcty;": "\u232D",
  "&dArr;": "\u21D3",
  "&dHar;": "\u2965",
  "&dagger;": "\u2020",
  "&daleth;": "\u2138",
  "&darr;": "\u2193",
  "&dash;": "\u2010",
  "&dashv;": "\u22A3",
  "&dbkarow;": "\u290F",
  "&dblac;": "\u02DD",
  "&dcaron;": "\u010F",
  "&dcy;": "\u0434",
  "&dd;": "\u2146",
  "&ddagger;": "\u2021",
  "&ddarr;": "\u21CA",
  "&ddotseq;": "\u2A77",
  "&deg": "\xB0",
  "&deg;": "\xB0",
  "&delta;": "\u03B4",
  "&demptyv;": "\u29B1",
  "&dfisht;": "\u297F",
  "&dfr;": "\u{1D521}",
  "&dharl;": "\u21C3",
  "&dharr;": "\u21C2",
  "&diam;": "\u22C4",
  "&diamond;": "\u22C4",
  "&diamondsuit;": "\u2666",
  "&diams;": "\u2666",
  "&die;": "\xA8",
  "&digamma;": "\u03DD",
  "&disin;": "\u22F2",
  "&div;": "\xF7",
  "&divide": "\xF7",
  "&divide;": "\xF7",
  "&divideontimes;": "\u22C7",
  "&divonx;": "\u22C7",
  "&djcy;": "\u0452",
  "&dlcorn;": "\u231E",
  "&dlcrop;": "\u230D",
  "&dollar;": "$",
  "&dopf;": "\u{1D555}",
  "&dot;": "\u02D9",
  "&doteq;": "\u2250",
  "&doteqdot;": "\u2251",
  "&dotminus;": "\u2238",
  "&dotplus;": "\u2214",
  "&dotsquare;": "\u22A1",
  "&doublebarwedge;": "\u2306",
  "&downarrow;": "\u2193",
  "&downdownarrows;": "\u21CA",
  "&downharpoonleft;": "\u21C3",
  "&downharpoonright;": "\u21C2",
  "&drbkarow;": "\u2910",
  "&drcorn;": "\u231F",
  "&drcrop;": "\u230C",
  "&dscr;": "\u{1D4B9}",
  "&dscy;": "\u0455",
  "&dsol;": "\u29F6",
  "&dstrok;": "\u0111",
  "&dtdot;": "\u22F1",
  "&dtri;": "\u25BF",
  "&dtrif;": "\u25BE",
  "&duarr;": "\u21F5",
  "&duhar;": "\u296F",
  "&dwangle;": "\u29A6",
  "&dzcy;": "\u045F",
  "&dzigrarr;": "\u27FF",
  "&eDDot;": "\u2A77",
  "&eDot;": "\u2251",
  "&eacute": "\xE9",
  "&eacute;": "\xE9",
  "&easter;": "\u2A6E",
  "&ecaron;": "\u011B",
  "&ecir;": "\u2256",
  "&ecirc": "\xEA",
  "&ecirc;": "\xEA",
  "&ecolon;": "\u2255",
  "&ecy;": "\u044D",
  "&edot;": "\u0117",
  "&ee;": "\u2147",
  "&efDot;": "\u2252",
  "&efr;": "\u{1D522}",
  "&eg;": "\u2A9A",
  "&egrave": "\xE8",
  "&egrave;": "\xE8",
  "&egs;": "\u2A96",
  "&egsdot;": "\u2A98",
  "&el;": "\u2A99",
  "&elinters;": "\u23E7",
  "&ell;": "\u2113",
  "&els;": "\u2A95",
  "&elsdot;": "\u2A97",
  "&emacr;": "\u0113",
  "&empty;": "\u2205",
  "&emptyset;": "\u2205",
  "&emptyv;": "\u2205",
  "&emsp13;": "\u2004",
  "&emsp14;": "\u2005",
  "&emsp;": "\u2003",
  "&eng;": "\u014B",
  "&ensp;": "\u2002",
  "&eogon;": "\u0119",
  "&eopf;": "\u{1D556}",
  "&epar;": "\u22D5",
  "&eparsl;": "\u29E3",
  "&eplus;": "\u2A71",
  "&epsi;": "\u03B5",
  "&epsilon;": "\u03B5",
  "&epsiv;": "\u03F5",
  "&eqcirc;": "\u2256",
  "&eqcolon;": "\u2255",
  "&eqsim;": "\u2242",
  "&eqslantgtr;": "\u2A96",
  "&eqslantless;": "\u2A95",
  "&equals;": "=",
  "&equest;": "\u225F",
  "&equiv;": "\u2261",
  "&equivDD;": "\u2A78",
  "&eqvparsl;": "\u29E5",
  "&erDot;": "\u2253",
  "&erarr;": "\u2971",
  "&escr;": "\u212F",
  "&esdot;": "\u2250",
  "&esim;": "\u2242",
  "&eta;": "\u03B7",
  "&eth": "\xF0",
  "&eth;": "\xF0",
  "&euml": "\xEB",
  "&euml;": "\xEB",
  "&euro;": "\u20AC",
  "&excl;": "!",
  "&exist;": "\u2203",
  "&expectation;": "\u2130",
  "&exponentiale;": "\u2147",
  "&fallingdotseq;": "\u2252",
  "&fcy;": "\u0444",
  "&female;": "\u2640",
  "&ffilig;": "\uFB03",
  "&fflig;": "\uFB00",
  "&ffllig;": "\uFB04",
  "&ffr;": "\u{1D523}",
  "&filig;": "\uFB01",
  "&fjlig;": "fj",
  "&flat;": "\u266D",
  "&fllig;": "\uFB02",
  "&fltns;": "\u25B1",
  "&fnof;": "\u0192",
  "&fopf;": "\u{1D557}",
  "&forall;": "\u2200",
  "&fork;": "\u22D4",
  "&forkv;": "\u2AD9",
  "&fpartint;": "\u2A0D",
  "&frac12": "\xBD",
  "&frac12;": "\xBD",
  "&frac13;": "\u2153",
  "&frac14": "\xBC",
  "&frac14;": "\xBC",
  "&frac15;": "\u2155",
  "&frac16;": "\u2159",
  "&frac18;": "\u215B",
  "&frac23;": "\u2154",
  "&frac25;": "\u2156",
  "&frac34": "\xBE",
  "&frac34;": "\xBE",
  "&frac35;": "\u2157",
  "&frac38;": "\u215C",
  "&frac45;": "\u2158",
  "&frac56;": "\u215A",
  "&frac58;": "\u215D",
  "&frac78;": "\u215E",
  "&frasl;": "\u2044",
  "&frown;": "\u2322",
  "&fscr;": "\u{1D4BB}",
  "&gE;": "\u2267",
  "&gEl;": "\u2A8C",
  "&gacute;": "\u01F5",
  "&gamma;": "\u03B3",
  "&gammad;": "\u03DD",
  "&gap;": "\u2A86",
  "&gbreve;": "\u011F",
  "&gcirc;": "\u011D",
  "&gcy;": "\u0433",
  "&gdot;": "\u0121",
  "&ge;": "\u2265",
  "&gel;": "\u22DB",
  "&geq;": "\u2265",
  "&geqq;": "\u2267",
  "&geqslant;": "\u2A7E",
  "&ges;": "\u2A7E",
  "&gescc;": "\u2AA9",
  "&gesdot;": "\u2A80",
  "&gesdoto;": "\u2A82",
  "&gesdotol;": "\u2A84",
  "&gesl;": "\u22DB\uFE00",
  "&gesles;": "\u2A94",
  "&gfr;": "\u{1D524}",
  "&gg;": "\u226B",
  "&ggg;": "\u22D9",
  "&gimel;": "\u2137",
  "&gjcy;": "\u0453",
  "&gl;": "\u2277",
  "&glE;": "\u2A92",
  "&gla;": "\u2AA5",
  "&glj;": "\u2AA4",
  "&gnE;": "\u2269",
  "&gnap;": "\u2A8A",
  "&gnapprox;": "\u2A8A",
  "&gne;": "\u2A88",
  "&gneq;": "\u2A88",
  "&gneqq;": "\u2269",
  "&gnsim;": "\u22E7",
  "&gopf;": "\u{1D558}",
  "&grave;": "`",
  "&gscr;": "\u210A",
  "&gsim;": "\u2273",
  "&gsime;": "\u2A8E",
  "&gsiml;": "\u2A90",
  "&gt": ">",
  "&gt;": ">",
  "&gtcc;": "\u2AA7",
  "&gtcir;": "\u2A7A",
  "&gtdot;": "\u22D7",
  "&gtlPar;": "\u2995",
  "&gtquest;": "\u2A7C",
  "&gtrapprox;": "\u2A86",
  "&gtrarr;": "\u2978",
  "&gtrdot;": "\u22D7",
  "&gtreqless;": "\u22DB",
  "&gtreqqless;": "\u2A8C",
  "&gtrless;": "\u2277",
  "&gtrsim;": "\u2273",
  "&gvertneqq;": "\u2269\uFE00",
  "&gvnE;": "\u2269\uFE00",
  "&hArr;": "\u21D4",
  "&hairsp;": "\u200A",
  "&half;": "\xBD",
  "&hamilt;": "\u210B",
  "&hardcy;": "\u044A",
  "&harr;": "\u2194",
  "&harrcir;": "\u2948",
  "&harrw;": "\u21AD",
  "&hbar;": "\u210F",
  "&hcirc;": "\u0125",
  "&hearts;": "\u2665",
  "&heartsuit;": "\u2665",
  "&hellip;": "\u2026",
  "&hercon;": "\u22B9",
  "&hfr;": "\u{1D525}",
  "&hksearow;": "\u2925",
  "&hkswarow;": "\u2926",
  "&hoarr;": "\u21FF",
  "&homtht;": "\u223B",
  "&hookleftarrow;": "\u21A9",
  "&hookrightarrow;": "\u21AA",
  "&hopf;": "\u{1D559}",
  "&horbar;": "\u2015",
  "&hscr;": "\u{1D4BD}",
  "&hslash;": "\u210F",
  "&hstrok;": "\u0127",
  "&hybull;": "\u2043",
  "&hyphen;": "\u2010",
  "&iacute": "\xED",
  "&iacute;": "\xED",
  "&ic;": "\u2063",
  "&icirc": "\xEE",
  "&icirc;": "\xEE",
  "&icy;": "\u0438",
  "&iecy;": "\u0435",
  "&iexcl": "\xA1",
  "&iexcl;": "\xA1",
  "&iff;": "\u21D4",
  "&ifr;": "\u{1D526}",
  "&igrave": "\xEC",
  "&igrave;": "\xEC",
  "&ii;": "\u2148",
  "&iiiint;": "\u2A0C",
  "&iiint;": "\u222D",
  "&iinfin;": "\u29DC",
  "&iiota;": "\u2129",
  "&ijlig;": "\u0133",
  "&imacr;": "\u012B",
  "&image;": "\u2111",
  "&imagline;": "\u2110",
  "&imagpart;": "\u2111",
  "&imath;": "\u0131",
  "&imof;": "\u22B7",
  "&imped;": "\u01B5",
  "&in;": "\u2208",
  "&incare;": "\u2105",
  "&infin;": "\u221E",
  "&infintie;": "\u29DD",
  "&inodot;": "\u0131",
  "&int;": "\u222B",
  "&intcal;": "\u22BA",
  "&integers;": "\u2124",
  "&intercal;": "\u22BA",
  "&intlarhk;": "\u2A17",
  "&intprod;": "\u2A3C",
  "&iocy;": "\u0451",
  "&iogon;": "\u012F",
  "&iopf;": "\u{1D55A}",
  "&iota;": "\u03B9",
  "&iprod;": "\u2A3C",
  "&iquest": "\xBF",
  "&iquest;": "\xBF",
  "&iscr;": "\u{1D4BE}",
  "&isin;": "\u2208",
  "&isinE;": "\u22F9",
  "&isindot;": "\u22F5",
  "&isins;": "\u22F4",
  "&isinsv;": "\u22F3",
  "&isinv;": "\u2208",
  "&it;": "\u2062",
  "&itilde;": "\u0129",
  "&iukcy;": "\u0456",
  "&iuml": "\xEF",
  "&iuml;": "\xEF",
  "&jcirc;": "\u0135",
  "&jcy;": "\u0439",
  "&jfr;": "\u{1D527}",
  "&jmath;": "\u0237",
  "&jopf;": "\u{1D55B}",
  "&jscr;": "\u{1D4BF}",
  "&jsercy;": "\u0458",
  "&jukcy;": "\u0454",
  "&kappa;": "\u03BA",
  "&kappav;": "\u03F0",
  "&kcedil;": "\u0137",
  "&kcy;": "\u043A",
  "&kfr;": "\u{1D528}",
  "&kgreen;": "\u0138",
  "&khcy;": "\u0445",
  "&kjcy;": "\u045C",
  "&kopf;": "\u{1D55C}",
  "&kscr;": "\u{1D4C0}",
  "&lAarr;": "\u21DA",
  "&lArr;": "\u21D0",
  "&lAtail;": "\u291B",
  "&lBarr;": "\u290E",
  "&lE;": "\u2266",
  "&lEg;": "\u2A8B",
  "&lHar;": "\u2962",
  "&lacute;": "\u013A",
  "&laemptyv;": "\u29B4",
  "&lagran;": "\u2112",
  "&lambda;": "\u03BB",
  "&lang;": "\u27E8",
  "&langd;": "\u2991",
  "&langle;": "\u27E8",
  "&lap;": "\u2A85",
  "&laquo": "\xAB",
  "&laquo;": "\xAB",
  "&larr;": "\u2190",
  "&larrb;": "\u21E4",
  "&larrbfs;": "\u291F",
  "&larrfs;": "\u291D",
  "&larrhk;": "\u21A9",
  "&larrlp;": "\u21AB",
  "&larrpl;": "\u2939",
  "&larrsim;": "\u2973",
  "&larrtl;": "\u21A2",
  "&lat;": "\u2AAB",
  "&latail;": "\u2919",
  "&late;": "\u2AAD",
  "&lates;": "\u2AAD\uFE00",
  "&lbarr;": "\u290C",
  "&lbbrk;": "\u2772",
  "&lbrace;": "{",
  "&lbrack;": "[",
  "&lbrke;": "\u298B",
  "&lbrksld;": "\u298F",
  "&lbrkslu;": "\u298D",
  "&lcaron;": "\u013E",
  "&lcedil;": "\u013C",
  "&lceil;": "\u2308",
  "&lcub;": "{",
  "&lcy;": "\u043B",
  "&ldca;": "\u2936",
  "&ldquo;": "\u201C",
  "&ldquor;": "\u201E",
  "&ldrdhar;": "\u2967",
  "&ldrushar;": "\u294B",
  "&ldsh;": "\u21B2",
  "&le;": "\u2264",
  "&leftarrow;": "\u2190",
  "&leftarrowtail;": "\u21A2",
  "&leftharpoondown;": "\u21BD",
  "&leftharpoonup;": "\u21BC",
  "&leftleftarrows;": "\u21C7",
  "&leftrightarrow;": "\u2194",
  "&leftrightarrows;": "\u21C6",
  "&leftrightharpoons;": "\u21CB",
  "&leftrightsquigarrow;": "\u21AD",
  "&leftthreetimes;": "\u22CB",
  "&leg;": "\u22DA",
  "&leq;": "\u2264",
  "&leqq;": "\u2266",
  "&leqslant;": "\u2A7D",
  "&les;": "\u2A7D",
  "&lescc;": "\u2AA8",
  "&lesdot;": "\u2A7F",
  "&lesdoto;": "\u2A81",
  "&lesdotor;": "\u2A83",
  "&lesg;": "\u22DA\uFE00",
  "&lesges;": "\u2A93",
  "&lessapprox;": "\u2A85",
  "&lessdot;": "\u22D6",
  "&lesseqgtr;": "\u22DA",
  "&lesseqqgtr;": "\u2A8B",
  "&lessgtr;": "\u2276",
  "&lesssim;": "\u2272",
  "&lfisht;": "\u297C",
  "&lfloor;": "\u230A",
  "&lfr;": "\u{1D529}",
  "&lg;": "\u2276",
  "&lgE;": "\u2A91",
  "&lhard;": "\u21BD",
  "&lharu;": "\u21BC",
  "&lharul;": "\u296A",
  "&lhblk;": "\u2584",
  "&ljcy;": "\u0459",
  "&ll;": "\u226A",
  "&llarr;": "\u21C7",
  "&llcorner;": "\u231E",
  "&llhard;": "\u296B",
  "&lltri;": "\u25FA",
  "&lmidot;": "\u0140",
  "&lmoust;": "\u23B0",
  "&lmoustache;": "\u23B0",
  "&lnE;": "\u2268",
  "&lnap;": "\u2A89",
  "&lnapprox;": "\u2A89",
  "&lne;": "\u2A87",
  "&lneq;": "\u2A87",
  "&lneqq;": "\u2268",
  "&lnsim;": "\u22E6",
  "&loang;": "\u27EC",
  "&loarr;": "\u21FD",
  "&lobrk;": "\u27E6",
  "&longleftarrow;": "\u27F5",
  "&longleftrightarrow;": "\u27F7",
  "&longmapsto;": "\u27FC",
  "&longrightarrow;": "\u27F6",
  "&looparrowleft;": "\u21AB",
  "&looparrowright;": "\u21AC",
  "&lopar;": "\u2985",
  "&lopf;": "\u{1D55D}",
  "&loplus;": "\u2A2D",
  "&lotimes;": "\u2A34",
  "&lowast;": "\u2217",
  "&lowbar;": "_",
  "&loz;": "\u25CA",
  "&lozenge;": "\u25CA",
  "&lozf;": "\u29EB",
  "&lpar;": "(",
  "&lparlt;": "\u2993",
  "&lrarr;": "\u21C6",
  "&lrcorner;": "\u231F",
  "&lrhar;": "\u21CB",
  "&lrhard;": "\u296D",
  "&lrm;": "\u200E",
  "&lrtri;": "\u22BF",
  "&lsaquo;": "\u2039",
  "&lscr;": "\u{1D4C1}",
  "&lsh;": "\u21B0",
  "&lsim;": "\u2272",
  "&lsime;": "\u2A8D",
  "&lsimg;": "\u2A8F",
  "&lsqb;": "[",
  "&lsquo;": "\u2018",
  "&lsquor;": "\u201A",
  "&lstrok;": "\u0142",
  "&lt": "<",
  "&lt;": "<",
  "&ltcc;": "\u2AA6",
  "&ltcir;": "\u2A79",
  "&ltdot;": "\u22D6",
  "&lthree;": "\u22CB",
  "&ltimes;": "\u22C9",
  "&ltlarr;": "\u2976",
  "&ltquest;": "\u2A7B",
  "&ltrPar;": "\u2996",
  "&ltri;": "\u25C3",
  "&ltrie;": "\u22B4",
  "&ltrif;": "\u25C2",
  "&lurdshar;": "\u294A",
  "&luruhar;": "\u2966",
  "&lvertneqq;": "\u2268\uFE00",
  "&lvnE;": "\u2268\uFE00",
  "&mDDot;": "\u223A",
  "&macr": "\xAF",
  "&macr;": "\xAF",
  "&male;": "\u2642",
  "&malt;": "\u2720",
  "&maltese;": "\u2720",
  "&map;": "\u21A6",
  "&mapsto;": "\u21A6",
  "&mapstodown;": "\u21A7",
  "&mapstoleft;": "\u21A4",
  "&mapstoup;": "\u21A5",
  "&marker;": "\u25AE",
  "&mcomma;": "\u2A29",
  "&mcy;": "\u043C",
  "&mdash;": "\u2014",
  "&measuredangle;": "\u2221",
  "&mfr;": "\u{1D52A}",
  "&mho;": "\u2127",
  "&micro": "\xB5",
  "&micro;": "\xB5",
  "&mid;": "\u2223",
  "&midast;": "*",
  "&midcir;": "\u2AF0",
  "&middot": "\xB7",
  "&middot;": "\xB7",
  "&minus;": "\u2212",
  "&minusb;": "\u229F",
  "&minusd;": "\u2238",
  "&minusdu;": "\u2A2A",
  "&mlcp;": "\u2ADB",
  "&mldr;": "\u2026",
  "&mnplus;": "\u2213",
  "&models;": "\u22A7",
  "&mopf;": "\u{1D55E}",
  "&mp;": "\u2213",
  "&mscr;": "\u{1D4C2}",
  "&mstpos;": "\u223E",
  "&mu;": "\u03BC",
  "&multimap;": "\u22B8",
  "&mumap;": "\u22B8",
  "&nGg;": "\u22D9\u0338",
  "&nGt;": "\u226B\u20D2",
  "&nGtv;": "\u226B\u0338",
  "&nLeftarrow;": "\u21CD",
  "&nLeftrightarrow;": "\u21CE",
  "&nLl;": "\u22D8\u0338",
  "&nLt;": "\u226A\u20D2",
  "&nLtv;": "\u226A\u0338",
  "&nRightarrow;": "\u21CF",
  "&nVDash;": "\u22AF",
  "&nVdash;": "\u22AE",
  "&nabla;": "\u2207",
  "&nacute;": "\u0144",
  "&nang;": "\u2220\u20D2",
  "&nap;": "\u2249",
  "&napE;": "\u2A70\u0338",
  "&napid;": "\u224B\u0338",
  "&napos;": "\u0149",
  "&napprox;": "\u2249",
  "&natur;": "\u266E",
  "&natural;": "\u266E",
  "&naturals;": "\u2115",
  "&nbsp": "\xA0",
  "&nbsp;": "\xA0",
  "&nbump;": "\u224E\u0338",
  "&nbumpe;": "\u224F\u0338",
  "&ncap;": "\u2A43",
  "&ncaron;": "\u0148",
  "&ncedil;": "\u0146",
  "&ncong;": "\u2247",
  "&ncongdot;": "\u2A6D\u0338",
  "&ncup;": "\u2A42",
  "&ncy;": "\u043D",
  "&ndash;": "\u2013",
  "&ne;": "\u2260",
  "&neArr;": "\u21D7",
  "&nearhk;": "\u2924",
  "&nearr;": "\u2197",
  "&nearrow;": "\u2197",
  "&nedot;": "\u2250\u0338",
  "&nequiv;": "\u2262",
  "&nesear;": "\u2928",
  "&nesim;": "\u2242\u0338",
  "&nexist;": "\u2204",
  "&nexists;": "\u2204",
  "&nfr;": "\u{1D52B}",
  "&ngE;": "\u2267\u0338",
  "&nge;": "\u2271",
  "&ngeq;": "\u2271",
  "&ngeqq;": "\u2267\u0338",
  "&ngeqslant;": "\u2A7E\u0338",
  "&nges;": "\u2A7E\u0338",
  "&ngsim;": "\u2275",
  "&ngt;": "\u226F",
  "&ngtr;": "\u226F",
  "&nhArr;": "\u21CE",
  "&nharr;": "\u21AE",
  "&nhpar;": "\u2AF2",
  "&ni;": "\u220B",
  "&nis;": "\u22FC",
  "&nisd;": "\u22FA",
  "&niv;": "\u220B",
  "&njcy;": "\u045A",
  "&nlArr;": "\u21CD",
  "&nlE;": "\u2266\u0338",
  "&nlarr;": "\u219A",
  "&nldr;": "\u2025",
  "&nle;": "\u2270",
  "&nleftarrow;": "\u219A",
  "&nleftrightarrow;": "\u21AE",
  "&nleq;": "\u2270",
  "&nleqq;": "\u2266\u0338",
  "&nleqslant;": "\u2A7D\u0338",
  "&nles;": "\u2A7D\u0338",
  "&nless;": "\u226E",
  "&nlsim;": "\u2274",
  "&nlt;": "\u226E",
  "&nltri;": "\u22EA",
  "&nltrie;": "\u22EC",
  "&nmid;": "\u2224",
  "&nopf;": "\u{1D55F}",
  "&not": "\xAC",
  "&not;": "\xAC",
  "&notin;": "\u2209",
  "&notinE;": "\u22F9\u0338",
  "&notindot;": "\u22F5\u0338",
  "&notinva;": "\u2209",
  "&notinvb;": "\u22F7",
  "&notinvc;": "\u22F6",
  "&notni;": "\u220C",
  "&notniva;": "\u220C",
  "&notnivb;": "\u22FE",
  "&notnivc;": "\u22FD",
  "&npar;": "\u2226",
  "&nparallel;": "\u2226",
  "&nparsl;": "\u2AFD\u20E5",
  "&npart;": "\u2202\u0338",
  "&npolint;": "\u2A14",
  "&npr;": "\u2280",
  "&nprcue;": "\u22E0",
  "&npre;": "\u2AAF\u0338",
  "&nprec;": "\u2280",
  "&npreceq;": "\u2AAF\u0338",
  "&nrArr;": "\u21CF",
  "&nrarr;": "\u219B",
  "&nrarrc;": "\u2933\u0338",
  "&nrarrw;": "\u219D\u0338",
  "&nrightarrow;": "\u219B",
  "&nrtri;": "\u22EB",
  "&nrtrie;": "\u22ED",
  "&nsc;": "\u2281",
  "&nsccue;": "\u22E1",
  "&nsce;": "\u2AB0\u0338",
  "&nscr;": "\u{1D4C3}",
  "&nshortmid;": "\u2224",
  "&nshortparallel;": "\u2226",
  "&nsim;": "\u2241",
  "&nsime;": "\u2244",
  "&nsimeq;": "\u2244",
  "&nsmid;": "\u2224",
  "&nspar;": "\u2226",
  "&nsqsube;": "\u22E2",
  "&nsqsupe;": "\u22E3",
  "&nsub;": "\u2284",
  "&nsubE;": "\u2AC5\u0338",
  "&nsube;": "\u2288",
  "&nsubset;": "\u2282\u20D2",
  "&nsubseteq;": "\u2288",
  "&nsubseteqq;": "\u2AC5\u0338",
  "&nsucc;": "\u2281",
  "&nsucceq;": "\u2AB0\u0338",
  "&nsup;": "\u2285",
  "&nsupE;": "\u2AC6\u0338",
  "&nsupe;": "\u2289",
  "&nsupset;": "\u2283\u20D2",
  "&nsupseteq;": "\u2289",
  "&nsupseteqq;": "\u2AC6\u0338",
  "&ntgl;": "\u2279",
  "&ntilde": "\xF1",
  "&ntilde;": "\xF1",
  "&ntlg;": "\u2278",
  "&ntriangleleft;": "\u22EA",
  "&ntrianglelefteq;": "\u22EC",
  "&ntriangleright;": "\u22EB",
  "&ntrianglerighteq;": "\u22ED",
  "&nu;": "\u03BD",
  "&num;": "#",
  "&numero;": "\u2116",
  "&numsp;": "\u2007",
  "&nvDash;": "\u22AD",
  "&nvHarr;": "\u2904",
  "&nvap;": "\u224D\u20D2",
  "&nvdash;": "\u22AC",
  "&nvge;": "\u2265\u20D2",
  "&nvgt;": ">\u20D2",
  "&nvinfin;": "\u29DE",
  "&nvlArr;": "\u2902",
  "&nvle;": "\u2264\u20D2",
  "&nvlt;": "<\u20D2",
  "&nvltrie;": "\u22B4\u20D2",
  "&nvrArr;": "\u2903",
  "&nvrtrie;": "\u22B5\u20D2",
  "&nvsim;": "\u223C\u20D2",
  "&nwArr;": "\u21D6",
  "&nwarhk;": "\u2923",
  "&nwarr;": "\u2196",
  "&nwarrow;": "\u2196",
  "&nwnear;": "\u2927",
  "&oS;": "\u24C8",
  "&oacute": "\xF3",
  "&oacute;": "\xF3",
  "&oast;": "\u229B",
  "&ocir;": "\u229A",
  "&ocirc": "\xF4",
  "&ocirc;": "\xF4",
  "&ocy;": "\u043E",
  "&odash;": "\u229D",
  "&odblac;": "\u0151",
  "&odiv;": "\u2A38",
  "&odot;": "\u2299",
  "&odsold;": "\u29BC",
  "&oelig;": "\u0153",
  "&ofcir;": "\u29BF",
  "&ofr;": "\u{1D52C}",
  "&ogon;": "\u02DB",
  "&ograve": "\xF2",
  "&ograve;": "\xF2",
  "&ogt;": "\u29C1",
  "&ohbar;": "\u29B5",
  "&ohm;": "\u03A9",
  "&oint;": "\u222E",
  "&olarr;": "\u21BA",
  "&olcir;": "\u29BE",
  "&olcross;": "\u29BB",
  "&oline;": "\u203E",
  "&olt;": "\u29C0",
  "&omacr;": "\u014D",
  "&omega;": "\u03C9",
  "&omicron;": "\u03BF",
  "&omid;": "\u29B6",
  "&ominus;": "\u2296",
  "&oopf;": "\u{1D560}",
  "&opar;": "\u29B7",
  "&operp;": "\u29B9",
  "&oplus;": "\u2295",
  "&or;": "\u2228",
  "&orarr;": "\u21BB",
  "&ord;": "\u2A5D",
  "&order;": "\u2134",
  "&orderof;": "\u2134",
  "&ordf": "\xAA",
  "&ordf;": "\xAA",
  "&ordm": "\xBA",
  "&ordm;": "\xBA",
  "&origof;": "\u22B6",
  "&oror;": "\u2A56",
  "&orslope;": "\u2A57",
  "&orv;": "\u2A5B",
  "&oscr;": "\u2134",
  "&oslash": "\xF8",
  "&oslash;": "\xF8",
  "&osol;": "\u2298",
  "&otilde": "\xF5",
  "&otilde;": "\xF5",
  "&otimes;": "\u2297",
  "&otimesas;": "\u2A36",
  "&ouml": "\xF6",
  "&ouml;": "\xF6",
  "&ovbar;": "\u233D",
  "&par;": "\u2225",
  "&para": "\xB6",
  "&para;": "\xB6",
  "&parallel;": "\u2225",
  "&parsim;": "\u2AF3",
  "&parsl;": "\u2AFD",
  "&part;": "\u2202",
  "&pcy;": "\u043F",
  "&percnt;": "%",
  "&period;": ".",
  "&permil;": "\u2030",
  "&perp;": "\u22A5",
  "&pertenk;": "\u2031",
  "&pfr;": "\u{1D52D}",
  "&phi;": "\u03C6",
  "&phiv;": "\u03D5",
  "&phmmat;": "\u2133",
  "&phone;": "\u260E",
  "&pi;": "\u03C0",
  "&pitchfork;": "\u22D4",
  "&piv;": "\u03D6",
  "&planck;": "\u210F",
  "&planckh;": "\u210E",
  "&plankv;": "\u210F",
  "&plus;": "+",
  "&plusacir;": "\u2A23",
  "&plusb;": "\u229E",
  "&pluscir;": "\u2A22",
  "&plusdo;": "\u2214",
  "&plusdu;": "\u2A25",
  "&pluse;": "\u2A72",
  "&plusmn": "\xB1",
  "&plusmn;": "\xB1",
  "&plussim;": "\u2A26",
  "&plustwo;": "\u2A27",
  "&pm;": "\xB1",
  "&pointint;": "\u2A15",
  "&popf;": "\u{1D561}",
  "&pound": "\xA3",
  "&pound;": "\xA3",
  "&pr;": "\u227A",
  "&prE;": "\u2AB3",
  "&prap;": "\u2AB7",
  "&prcue;": "\u227C",
  "&pre;": "\u2AAF",
  "&prec;": "\u227A",
  "&precapprox;": "\u2AB7",
  "&preccurlyeq;": "\u227C",
  "&preceq;": "\u2AAF",
  "&precnapprox;": "\u2AB9",
  "&precneqq;": "\u2AB5",
  "&precnsim;": "\u22E8",
  "&precsim;": "\u227E",
  "&prime;": "\u2032",
  "&primes;": "\u2119",
  "&prnE;": "\u2AB5",
  "&prnap;": "\u2AB9",
  "&prnsim;": "\u22E8",
  "&prod;": "\u220F",
  "&profalar;": "\u232E",
  "&profline;": "\u2312",
  "&profsurf;": "\u2313",
  "&prop;": "\u221D",
  "&propto;": "\u221D",
  "&prsim;": "\u227E",
  "&prurel;": "\u22B0",
  "&pscr;": "\u{1D4C5}",
  "&psi;": "\u03C8",
  "&puncsp;": "\u2008",
  "&qfr;": "\u{1D52E}",
  "&qint;": "\u2A0C",
  "&qopf;": "\u{1D562}",
  "&qprime;": "\u2057",
  "&qscr;": "\u{1D4C6}",
  "&quaternions;": "\u210D",
  "&quatint;": "\u2A16",
  "&quest;": "?",
  "&questeq;": "\u225F",
  "&quot": '"',
  "&quot;": '"',
  "&rAarr;": "\u21DB",
  "&rArr;": "\u21D2",
  "&rAtail;": "\u291C",
  "&rBarr;": "\u290F",
  "&rHar;": "\u2964",
  "&race;": "\u223D\u0331",
  "&racute;": "\u0155",
  "&radic;": "\u221A",
  "&raemptyv;": "\u29B3",
  "&rang;": "\u27E9",
  "&rangd;": "\u2992",
  "&range;": "\u29A5",
  "&rangle;": "\u27E9",
  "&raquo": "\xBB",
  "&raquo;": "\xBB",
  "&rarr;": "\u2192",
  "&rarrap;": "\u2975",
  "&rarrb;": "\u21E5",
  "&rarrbfs;": "\u2920",
  "&rarrc;": "\u2933",
  "&rarrfs;": "\u291E",
  "&rarrhk;": "\u21AA",
  "&rarrlp;": "\u21AC",
  "&rarrpl;": "\u2945",
  "&rarrsim;": "\u2974",
  "&rarrtl;": "\u21A3",
  "&rarrw;": "\u219D",
  "&ratail;": "\u291A",
  "&ratio;": "\u2236",
  "&rationals;": "\u211A",
  "&rbarr;": "\u290D",
  "&rbbrk;": "\u2773",
  "&rbrace;": "}",
  "&rbrack;": "]",
  "&rbrke;": "\u298C",
  "&rbrksld;": "\u298E",
  "&rbrkslu;": "\u2990",
  "&rcaron;": "\u0159",
  "&rcedil;": "\u0157",
  "&rceil;": "\u2309",
  "&rcub;": "}",
  "&rcy;": "\u0440",
  "&rdca;": "\u2937",
  "&rdldhar;": "\u2969",
  "&rdquo;": "\u201D",
  "&rdquor;": "\u201D",
  "&rdsh;": "\u21B3",
  "&real;": "\u211C",
  "&realine;": "\u211B",
  "&realpart;": "\u211C",
  "&reals;": "\u211D",
  "&rect;": "\u25AD",
  "&reg": "\xAE",
  "&reg;": "\xAE",
  "&rfisht;": "\u297D",
  "&rfloor;": "\u230B",
  "&rfr;": "\u{1D52F}",
  "&rhard;": "\u21C1",
  "&rharu;": "\u21C0",
  "&rharul;": "\u296C",
  "&rho;": "\u03C1",
  "&rhov;": "\u03F1",
  "&rightarrow;": "\u2192",
  "&rightarrowtail;": "\u21A3",
  "&rightharpoondown;": "\u21C1",
  "&rightharpoonup;": "\u21C0",
  "&rightleftarrows;": "\u21C4",
  "&rightleftharpoons;": "\u21CC",
  "&rightrightarrows;": "\u21C9",
  "&rightsquigarrow;": "\u219D",
  "&rightthreetimes;": "\u22CC",
  "&ring;": "\u02DA",
  "&risingdotseq;": "\u2253",
  "&rlarr;": "\u21C4",
  "&rlhar;": "\u21CC",
  "&rlm;": "\u200F",
  "&rmoust;": "\u23B1",
  "&rmoustache;": "\u23B1",
  "&rnmid;": "\u2AEE",
  "&roang;": "\u27ED",
  "&roarr;": "\u21FE",
  "&robrk;": "\u27E7",
  "&ropar;": "\u2986",
  "&ropf;": "\u{1D563}",
  "&roplus;": "\u2A2E",
  "&rotimes;": "\u2A35",
  "&rpar;": ")",
  "&rpargt;": "\u2994",
  "&rppolint;": "\u2A12",
  "&rrarr;": "\u21C9",
  "&rsaquo;": "\u203A",
  "&rscr;": "\u{1D4C7}",
  "&rsh;": "\u21B1",
  "&rsqb;": "]",
  "&rsquo;": "\u2019",
  "&rsquor;": "\u2019",
  "&rthree;": "\u22CC",
  "&rtimes;": "\u22CA",
  "&rtri;": "\u25B9",
  "&rtrie;": "\u22B5",
  "&rtrif;": "\u25B8",
  "&rtriltri;": "\u29CE",
  "&ruluhar;": "\u2968",
  "&rx;": "\u211E",
  "&sacute;": "\u015B",
  "&sbquo;": "\u201A",
  "&sc;": "\u227B",
  "&scE;": "\u2AB4",
  "&scap;": "\u2AB8",
  "&scaron;": "\u0161",
  "&sccue;": "\u227D",
  "&sce;": "\u2AB0",
  "&scedil;": "\u015F",
  "&scirc;": "\u015D",
  "&scnE;": "\u2AB6",
  "&scnap;": "\u2ABA",
  "&scnsim;": "\u22E9",
  "&scpolint;": "\u2A13",
  "&scsim;": "\u227F",
  "&scy;": "\u0441",
  "&sdot;": "\u22C5",
  "&sdotb;": "\u22A1",
  "&sdote;": "\u2A66",
  "&seArr;": "\u21D8",
  "&searhk;": "\u2925",
  "&searr;": "\u2198",
  "&searrow;": "\u2198",
  "&sect": "\xA7",
  "&sect;": "\xA7",
  "&semi;": ";",
  "&seswar;": "\u2929",
  "&setminus;": "\u2216",
  "&setmn;": "\u2216",
  "&sext;": "\u2736",
  "&sfr;": "\u{1D530}",
  "&sfrown;": "\u2322",
  "&sharp;": "\u266F",
  "&shchcy;": "\u0449",
  "&shcy;": "\u0448",
  "&shortmid;": "\u2223",
  "&shortparallel;": "\u2225",
  "&shy": "\xAD",
  "&shy;": "\xAD",
  "&sigma;": "\u03C3",
  "&sigmaf;": "\u03C2",
  "&sigmav;": "\u03C2",
  "&sim;": "\u223C",
  "&simdot;": "\u2A6A",
  "&sime;": "\u2243",
  "&simeq;": "\u2243",
  "&simg;": "\u2A9E",
  "&simgE;": "\u2AA0",
  "&siml;": "\u2A9D",
  "&simlE;": "\u2A9F",
  "&simne;": "\u2246",
  "&simplus;": "\u2A24",
  "&simrarr;": "\u2972",
  "&slarr;": "\u2190",
  "&smallsetminus;": "\u2216",
  "&smashp;": "\u2A33",
  "&smeparsl;": "\u29E4",
  "&smid;": "\u2223",
  "&smile;": "\u2323",
  "&smt;": "\u2AAA",
  "&smte;": "\u2AAC",
  "&smtes;": "\u2AAC\uFE00",
  "&softcy;": "\u044C",
  "&sol;": "/",
  "&solb;": "\u29C4",
  "&solbar;": "\u233F",
  "&sopf;": "\u{1D564}",
  "&spades;": "\u2660",
  "&spadesuit;": "\u2660",
  "&spar;": "\u2225",
  "&sqcap;": "\u2293",
  "&sqcaps;": "\u2293\uFE00",
  "&sqcup;": "\u2294",
  "&sqcups;": "\u2294\uFE00",
  "&sqsub;": "\u228F",
  "&sqsube;": "\u2291",
  "&sqsubset;": "\u228F",
  "&sqsubseteq;": "\u2291",
  "&sqsup;": "\u2290",
  "&sqsupe;": "\u2292",
  "&sqsupset;": "\u2290",
  "&sqsupseteq;": "\u2292",
  "&squ;": "\u25A1",
  "&square;": "\u25A1",
  "&squarf;": "\u25AA",
  "&squf;": "\u25AA",
  "&srarr;": "\u2192",
  "&sscr;": "\u{1D4C8}",
  "&ssetmn;": "\u2216",
  "&ssmile;": "\u2323",
  "&sstarf;": "\u22C6",
  "&star;": "\u2606",
  "&starf;": "\u2605",
  "&straightepsilon;": "\u03F5",
  "&straightphi;": "\u03D5",
  "&strns;": "\xAF",
  "&sub;": "\u2282",
  "&subE;": "\u2AC5",
  "&subdot;": "\u2ABD",
  "&sube;": "\u2286",
  "&subedot;": "\u2AC3",
  "&submult;": "\u2AC1",
  "&subnE;": "\u2ACB",
  "&subne;": "\u228A",
  "&subplus;": "\u2ABF",
  "&subrarr;": "\u2979",
  "&subset;": "\u2282",
  "&subseteq;": "\u2286",
  "&subseteqq;": "\u2AC5",
  "&subsetneq;": "\u228A",
  "&subsetneqq;": "\u2ACB",
  "&subsim;": "\u2AC7",
  "&subsub;": "\u2AD5",
  "&subsup;": "\u2AD3",
  "&succ;": "\u227B",
  "&succapprox;": "\u2AB8",
  "&succcurlyeq;": "\u227D",
  "&succeq;": "\u2AB0",
  "&succnapprox;": "\u2ABA",
  "&succneqq;": "\u2AB6",
  "&succnsim;": "\u22E9",
  "&succsim;": "\u227F",
  "&sum;": "\u2211",
  "&sung;": "\u266A",
  "&sup1": "\xB9",
  "&sup1;": "\xB9",
  "&sup2": "\xB2",
  "&sup2;": "\xB2",
  "&sup3": "\xB3",
  "&sup3;": "\xB3",
  "&sup;": "\u2283",
  "&supE;": "\u2AC6",
  "&supdot;": "\u2ABE",
  "&supdsub;": "\u2AD8",
  "&supe;": "\u2287",
  "&supedot;": "\u2AC4",
  "&suphsol;": "\u27C9",
  "&suphsub;": "\u2AD7",
  "&suplarr;": "\u297B",
  "&supmult;": "\u2AC2",
  "&supnE;": "\u2ACC",
  "&supne;": "\u228B",
  "&supplus;": "\u2AC0",
  "&supset;": "\u2283",
  "&supseteq;": "\u2287",
  "&supseteqq;": "\u2AC6",
  "&supsetneq;": "\u228B",
  "&supsetneqq;": "\u2ACC",
  "&supsim;": "\u2AC8",
  "&supsub;": "\u2AD4",
  "&supsup;": "\u2AD6",
  "&swArr;": "\u21D9",
  "&swarhk;": "\u2926",
  "&swarr;": "\u2199",
  "&swarrow;": "\u2199",
  "&swnwar;": "\u292A",
  "&szlig": "\xDF",
  "&szlig;": "\xDF",
  "&target;": "\u2316",
  "&tau;": "\u03C4",
  "&tbrk;": "\u23B4",
  "&tcaron;": "\u0165",
  "&tcedil;": "\u0163",
  "&tcy;": "\u0442",
  "&tdot;": "\u20DB",
  "&telrec;": "\u2315",
  "&tfr;": "\u{1D531}",
  "&there4;": "\u2234",
  "&therefore;": "\u2234",
  "&theta;": "\u03B8",
  "&thetasym;": "\u03D1",
  "&thetav;": "\u03D1",
  "&thickapprox;": "\u2248",
  "&thicksim;": "\u223C",
  "&thinsp;": "\u2009",
  "&thkap;": "\u2248",
  "&thksim;": "\u223C",
  "&thorn": "\xFE",
  "&thorn;": "\xFE",
  "&tilde;": "\u02DC",
  "&times": "\xD7",
  "&times;": "\xD7",
  "&timesb;": "\u22A0",
  "&timesbar;": "\u2A31",
  "&timesd;": "\u2A30",
  "&tint;": "\u222D",
  "&toea;": "\u2928",
  "&top;": "\u22A4",
  "&topbot;": "\u2336",
  "&topcir;": "\u2AF1",
  "&topf;": "\u{1D565}",
  "&topfork;": "\u2ADA",
  "&tosa;": "\u2929",
  "&tprime;": "\u2034",
  "&trade;": "\u2122",
  "&triangle;": "\u25B5",
  "&triangledown;": "\u25BF",
  "&triangleleft;": "\u25C3",
  "&trianglelefteq;": "\u22B4",
  "&triangleq;": "\u225C",
  "&triangleright;": "\u25B9",
  "&trianglerighteq;": "\u22B5",
  "&tridot;": "\u25EC",
  "&trie;": "\u225C",
  "&triminus;": "\u2A3A",
  "&triplus;": "\u2A39",
  "&trisb;": "\u29CD",
  "&tritime;": "\u2A3B",
  "&trpezium;": "\u23E2",
  "&tscr;": "\u{1D4C9}",
  "&tscy;": "\u0446",
  "&tshcy;": "\u045B",
  "&tstrok;": "\u0167",
  "&twixt;": "\u226C",
  "&twoheadleftarrow;": "\u219E",
  "&twoheadrightarrow;": "\u21A0",
  "&uArr;": "\u21D1",
  "&uHar;": "\u2963",
  "&uacute": "\xFA",
  "&uacute;": "\xFA",
  "&uarr;": "\u2191",
  "&ubrcy;": "\u045E",
  "&ubreve;": "\u016D",
  "&ucirc": "\xFB",
  "&ucirc;": "\xFB",
  "&ucy;": "\u0443",
  "&udarr;": "\u21C5",
  "&udblac;": "\u0171",
  "&udhar;": "\u296E",
  "&ufisht;": "\u297E",
  "&ufr;": "\u{1D532}",
  "&ugrave": "\xF9",
  "&ugrave;": "\xF9",
  "&uharl;": "\u21BF",
  "&uharr;": "\u21BE",
  "&uhblk;": "\u2580",
  "&ulcorn;": "\u231C",
  "&ulcorner;": "\u231C",
  "&ulcrop;": "\u230F",
  "&ultri;": "\u25F8",
  "&umacr;": "\u016B",
  "&uml": "\xA8",
  "&uml;": "\xA8",
  "&uogon;": "\u0173",
  "&uopf;": "\u{1D566}",
  "&uparrow;": "\u2191",
  "&updownarrow;": "\u2195",
  "&upharpoonleft;": "\u21BF",
  "&upharpoonright;": "\u21BE",
  "&uplus;": "\u228E",
  "&upsi;": "\u03C5",
  "&upsih;": "\u03D2",
  "&upsilon;": "\u03C5",
  "&upuparrows;": "\u21C8",
  "&urcorn;": "\u231D",
  "&urcorner;": "\u231D",
  "&urcrop;": "\u230E",
  "&uring;": "\u016F",
  "&urtri;": "\u25F9",
  "&uscr;": "\u{1D4CA}",
  "&utdot;": "\u22F0",
  "&utilde;": "\u0169",
  "&utri;": "\u25B5",
  "&utrif;": "\u25B4",
  "&uuarr;": "\u21C8",
  "&uuml": "\xFC",
  "&uuml;": "\xFC",
  "&uwangle;": "\u29A7",
  "&vArr;": "\u21D5",
  "&vBar;": "\u2AE8",
  "&vBarv;": "\u2AE9",
  "&vDash;": "\u22A8",
  "&vangrt;": "\u299C",
  "&varepsilon;": "\u03F5",
  "&varkappa;": "\u03F0",
  "&varnothing;": "\u2205",
  "&varphi;": "\u03D5",
  "&varpi;": "\u03D6",
  "&varpropto;": "\u221D",
  "&varr;": "\u2195",
  "&varrho;": "\u03F1",
  "&varsigma;": "\u03C2",
  "&varsubsetneq;": "\u228A\uFE00",
  "&varsubsetneqq;": "\u2ACB\uFE00",
  "&varsupsetneq;": "\u228B\uFE00",
  "&varsupsetneqq;": "\u2ACC\uFE00",
  "&vartheta;": "\u03D1",
  "&vartriangleleft;": "\u22B2",
  "&vartriangleright;": "\u22B3",
  "&vcy;": "\u0432",
  "&vdash;": "\u22A2",
  "&vee;": "\u2228",
  "&veebar;": "\u22BB",
  "&veeeq;": "\u225A",
  "&vellip;": "\u22EE",
  "&verbar;": "|",
  "&vert;": "|",
  "&vfr;": "\u{1D533}",
  "&vltri;": "\u22B2",
  "&vnsub;": "\u2282\u20D2",
  "&vnsup;": "\u2283\u20D2",
  "&vopf;": "\u{1D567}",
  "&vprop;": "\u221D",
  "&vrtri;": "\u22B3",
  "&vscr;": "\u{1D4CB}",
  "&vsubnE;": "\u2ACB\uFE00",
  "&vsubne;": "\u228A\uFE00",
  "&vsupnE;": "\u2ACC\uFE00",
  "&vsupne;": "\u228B\uFE00",
  "&vzigzag;": "\u299A",
  "&wcirc;": "\u0175",
  "&wedbar;": "\u2A5F",
  "&wedge;": "\u2227",
  "&wedgeq;": "\u2259",
  "&weierp;": "\u2118",
  "&wfr;": "\u{1D534}",
  "&wopf;": "\u{1D568}",
  "&wp;": "\u2118",
  "&wr;": "\u2240",
  "&wreath;": "\u2240",
  "&wscr;": "\u{1D4CC}",
  "&xcap;": "\u22C2",
  "&xcirc;": "\u25EF",
  "&xcup;": "\u22C3",
  "&xdtri;": "\u25BD",
  "&xfr;": "\u{1D535}",
  "&xhArr;": "\u27FA",
  "&xharr;": "\u27F7",
  "&xi;": "\u03BE",
  "&xlArr;": "\u27F8",
  "&xlarr;": "\u27F5",
  "&xmap;": "\u27FC",
  "&xnis;": "\u22FB",
  "&xodot;": "\u2A00",
  "&xopf;": "\u{1D569}",
  "&xoplus;": "\u2A01",
  "&xotime;": "\u2A02",
  "&xrArr;": "\u27F9",
  "&xrarr;": "\u27F6",
  "&xscr;": "\u{1D4CD}",
  "&xsqcup;": "\u2A06",
  "&xuplus;": "\u2A04",
  "&xutri;": "\u25B3",
  "&xvee;": "\u22C1",
  "&xwedge;": "\u22C0",
  "&yacute": "\xFD",
  "&yacute;": "\xFD",
  "&yacy;": "\u044F",
  "&ycirc;": "\u0177",
  "&ycy;": "\u044B",
  "&yen": "\xA5",
  "&yen;": "\xA5",
  "&yfr;": "\u{1D536}",
  "&yicy;": "\u0457",
  "&yopf;": "\u{1D56A}",
  "&yscr;": "\u{1D4CE}",
  "&yucy;": "\u044E",
  "&yuml": "\xFF",
  "&yuml;": "\xFF",
  "&zacute;": "\u017A",
  "&zcaron;": "\u017E",
  "&zcy;": "\u0437",
  "&zdot;": "\u017C",
  "&zeetrf;": "\u2128",
  "&zeta;": "\u03B6",
  "&zfr;": "\u{1D537}",
  "&zhcy;": "\u0436",
  "&zigrarr;": "\u21DD",
  "&zopf;": "\u{1D56B}",
  "&zscr;": "\u{1D4CF}",
  "&zwj;": "\u200D",
  "&zwnj;": "\u200C"
};
var html_entities_default = htmlEntities;

// node_modules/postal-mime/src/text-format.js
function decodeHTMLEntities(str) {
  return str.replace(/&(#\d+|#x[a-f0-9]+|[a-z]+\d*);?/gi, (match2, entity) => {
    if (typeof html_entities_default[match2] === "string") {
      return html_entities_default[match2];
    }
    if (entity.charAt(0) !== "#" || match2.charAt(match2.length - 1) !== ";") {
      return match2;
    }
    let codePoint;
    if (entity.charAt(1) === "x") {
      codePoint = parseInt(entity.substr(2), 16);
    } else {
      codePoint = parseInt(entity.substr(1), 10);
    }
    let output = "";
    if (codePoint >= 55296 && codePoint <= 57343 || codePoint > 1114111) {
      return "\uFFFD";
    }
    if (codePoint > 65535) {
      codePoint -= 65536;
      output += String.fromCharCode(codePoint >>> 10 & 1023 | 55296);
      codePoint = 56320 | codePoint & 1023;
    }
    output += String.fromCharCode(codePoint);
    return output;
  });
}
__name(decodeHTMLEntities, "decodeHTMLEntities");
function escapeHtml(str) {
  return str.trim().replace(/[<>"'?&]/g, (c) => {
    let hex = c.charCodeAt(0).toString(16);
    if (hex.length < 2) {
      hex = "0" + hex;
    }
    return "&#x" + hex.toUpperCase() + ";";
  });
}
__name(escapeHtml, "escapeHtml");
function textToHtml(str) {
  let html = escapeHtml(str).replace(/\n/g, "<br />");
  return "<div>" + html + "</div>";
}
__name(textToHtml, "textToHtml");
function htmlToText(str) {
  str = str.replace(/\r?\n/g, "").replace(/<\!\-\-.*?\-\->/gi, " ").replace(/<br\b[^>]*>/gi, "\n").replace(/<\/?(p|div|table|tr|td|th)\b[^>]*>/gi, "\n\n").replace(/<script\b[^>]*>.*?<\/script\b[^>]*>/gi, " ").replace(/^.*<body\b[^>]*>/i, "").replace(/^.*<\/head\b[^>]*>/i, "").replace(/^.*<\!doctype\b[^>]*>/i, "").replace(/<\/body\b[^>]*>.*$/i, "").replace(/<\/html\b[^>]*>.*$/i, "").replace(/<a\b[^>]*href\s*=\s*["']?([^\s"']+)[^>]*>/gi, " ($1) ").replace(/<\/?(span|em|i|strong|b|u|a)\b[^>]*>/gi, "").replace(/<li\b[^>]*>[\n\u0001\s]*/gi, "* ").replace(/<hr\b[^>]*>/g, "\n-------------\n").replace(/<[^>]*>/g, " ").replace(/\u0001/g, "\n").replace(/[ \t]+/g, " ").replace(/^\s+$/gm, "").replace(/\n\n+/g, "\n\n").replace(/^\n+/, "\n").replace(/\n+$/, "\n");
  str = decodeHTMLEntities(str);
  return str;
}
__name(htmlToText, "htmlToText");
function formatTextAddress(address) {
  return [].concat(address.name || []).concat(address.name ? `<${address.address}>` : address.address).join(" ");
}
__name(formatTextAddress, "formatTextAddress");
function formatTextAddresses(addresses) {
  let parts = [];
  let processAddress = /* @__PURE__ */ __name((address, partCounter) => {
    if (partCounter) {
      parts.push(", ");
    }
    if (address.group) {
      let groupStart = `${address.name}:`;
      let groupEnd = `;`;
      parts.push(groupStart);
      address.group.forEach(processAddress);
      parts.push(groupEnd);
    } else {
      parts.push(formatTextAddress(address));
    }
  }, "processAddress");
  addresses.forEach(processAddress);
  return parts.join("");
}
__name(formatTextAddresses, "formatTextAddresses");
function formatHtmlAddress(address) {
  return `<a href="mailto:${escapeHtml(address.address)}" class="postal-email-address">${escapeHtml(address.name || `<${address.address}>`)}</a>`;
}
__name(formatHtmlAddress, "formatHtmlAddress");
function formatHtmlAddresses(addresses) {
  let parts = [];
  let processAddress = /* @__PURE__ */ __name((address, partCounter) => {
    if (partCounter) {
      parts.push('<span class="postal-email-address-separator">, </span>');
    }
    if (address.group) {
      let groupStart = `<span class="postal-email-address-group">${escapeHtml(address.name)}:</span>`;
      let groupEnd = `<span class="postal-email-address-group">;</span>`;
      parts.push(groupStart);
      address.group.forEach(processAddress);
      parts.push(groupEnd);
    } else {
      parts.push(formatHtmlAddress(address));
    }
  }, "processAddress");
  addresses.forEach(processAddress);
  return parts.join(" ");
}
__name(formatHtmlAddresses, "formatHtmlAddresses");
function foldLines(str, lineLength, afterSpace) {
  str = (str || "").toString();
  lineLength = lineLength || 76;
  let pos = 0, len = str.length, result = "", line, match2;
  while (pos < len) {
    line = str.substr(pos, lineLength);
    if (line.length < lineLength) {
      result += line;
      break;
    }
    if (match2 = line.match(/^[^\n\r]*(\r?\n|\r)/)) {
      line = match2[0];
      result += line;
      pos += line.length;
      continue;
    } else if ((match2 = line.match(/(\s+)[^\s]*$/)) && match2[0].length - (afterSpace ? (match2[1] || "").length : 0) < line.length) {
      line = line.substr(0, line.length - (match2[0].length - (afterSpace ? (match2[1] || "").length : 0)));
    } else if (match2 = str.substr(pos + line.length).match(/^[^\s]+(\s*)/)) {
      line = line + match2[0].substr(0, match2[0].length - (!afterSpace ? (match2[1] || "").length : 0));
    }
    result += line;
    pos += line.length;
    if (pos < len) {
      result += "\r\n";
    }
  }
  return result;
}
__name(foldLines, "foldLines");
function formatTextHeader(message) {
  let rows = [];
  if (message.from) {
    rows.push({ key: "From", val: formatTextAddress(message.from) });
  }
  if (message.subject) {
    rows.push({ key: "Subject", val: message.subject });
  }
  if (message.date) {
    let dateOptions = {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false
    };
    let dateStr = typeof Intl === "undefined" ? message.date : new Intl.DateTimeFormat("default", dateOptions).format(new Date(message.date));
    rows.push({ key: "Date", val: dateStr });
  }
  if (message.to && message.to.length) {
    rows.push({ key: "To", val: formatTextAddresses(message.to) });
  }
  if (message.cc && message.cc.length) {
    rows.push({ key: "Cc", val: formatTextAddresses(message.cc) });
  }
  if (message.bcc && message.bcc.length) {
    rows.push({ key: "Bcc", val: formatTextAddresses(message.bcc) });
  }
  let maxKeyLength = rows.map((r) => r.key.length).reduce((acc, cur) => {
    return cur > acc ? cur : acc;
  }, 0);
  rows = rows.flatMap((row) => {
    let sepLen = maxKeyLength - row.key.length;
    let prefix = `${row.key}: ${" ".repeat(sepLen)}`;
    let emptyPrefix = `${" ".repeat(row.key.length + 1)} ${" ".repeat(sepLen)}`;
    let foldedLines = foldLines(row.val, 80, true).split(/\r?\n/).map((line) => line.trim());
    return foldedLines.map((line, i) => `${i ? emptyPrefix : prefix}${line}`);
  });
  let maxLineLength = rows.map((r) => r.length).reduce((acc, cur) => {
    return cur > acc ? cur : acc;
  }, 0);
  let lineMarker = "-".repeat(maxLineLength);
  let template = `
${lineMarker}
${rows.join("\n")}
${lineMarker}
`;
  return template;
}
__name(formatTextHeader, "formatTextHeader");
function formatHtmlHeader(message) {
  let rows = [];
  if (message.from) {
    rows.push(
      `<div class="postal-email-header-key">From</div><div class="postal-email-header-value">${formatHtmlAddress(message.from)}</div>`
    );
  }
  if (message.subject) {
    rows.push(
      `<div class="postal-email-header-key">Subject</div><div class="postal-email-header-value postal-email-header-subject">${escapeHtml(
        message.subject
      )}</div>`
    );
  }
  if (message.date) {
    let dateOptions = {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false
    };
    let dateStr = typeof Intl === "undefined" ? message.date : new Intl.DateTimeFormat("default", dateOptions).format(new Date(message.date));
    rows.push(
      `<div class="postal-email-header-key">Date</div><div class="postal-email-header-value postal-email-header-date" data-date="${escapeHtml(
        message.date
      )}">${escapeHtml(dateStr)}</div>`
    );
  }
  if (message.to && message.to.length) {
    rows.push(
      `<div class="postal-email-header-key">To</div><div class="postal-email-header-value">${formatHtmlAddresses(message.to)}</div>`
    );
  }
  if (message.cc && message.cc.length) {
    rows.push(
      `<div class="postal-email-header-key">Cc</div><div class="postal-email-header-value">${formatHtmlAddresses(message.cc)}</div>`
    );
  }
  if (message.bcc && message.bcc.length) {
    rows.push(
      `<div class="postal-email-header-key">Bcc</div><div class="postal-email-header-value">${formatHtmlAddresses(message.bcc)}</div>`
    );
  }
  let template = `<div class="postal-email-header">${rows.length ? '<div class="postal-email-header-row">' : ""}${rows.join(
    '</div>\n<div class="postal-email-header-row">'
  )}${rows.length ? "</div>" : ""}</div>`;
  return template;
}
__name(formatHtmlHeader, "formatHtmlHeader");

// node_modules/postal-mime/src/address-parser.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
function _handleAddress(tokens, depth) {
  let isGroup = false;
  let state = "text";
  let address;
  let addresses = [];
  let data = {
    address: [],
    comment: [],
    group: [],
    text: [],
    textWasQuoted: []
    // Track which text tokens came from inside quotes
  };
  let i;
  let len;
  let insideQuotes = false;
  for (i = 0, len = tokens.length; i < len; i++) {
    let token = tokens[i];
    let prevToken = i ? tokens[i - 1] : null;
    if (token.type === "operator") {
      switch (token.value) {
        case "<":
          state = "address";
          insideQuotes = false;
          break;
        case "(":
          state = "comment";
          insideQuotes = false;
          break;
        case ":":
          state = "group";
          isGroup = true;
          insideQuotes = false;
          break;
        case '"':
          insideQuotes = !insideQuotes;
          state = "text";
          break;
        default:
          state = "text";
          insideQuotes = false;
          break;
      }
    } else if (token.value) {
      if (state === "address") {
        token.value = token.value.replace(/^[^<]*<\s*/, "");
      }
      if (prevToken && prevToken.noBreak && data[state].length) {
        data[state][data[state].length - 1] += token.value;
        if (state === "text" && insideQuotes) {
          data.textWasQuoted[data.textWasQuoted.length - 1] = true;
        }
      } else {
        data[state].push(token.value);
        if (state === "text") {
          data.textWasQuoted.push(insideQuotes);
        }
      }
    }
  }
  if (!data.text.length && data.comment.length) {
    data.text = data.comment;
    data.comment = [];
  }
  if (isGroup) {
    data.text = data.text.join(" ");
    let groupMembers = [];
    if (data.group.length) {
      let parsedGroup = addressParser(data.group.join(","), { _depth: depth + 1 });
      parsedGroup.forEach((member) => {
        if (member.group) {
          groupMembers = groupMembers.concat(member.group);
        } else {
          groupMembers.push(member);
        }
      });
    }
    addresses.push({
      name: decodeWords(data.text || address && address.name),
      group: groupMembers
    });
  } else {
    if (!data.address.length && data.text.length) {
      for (i = data.text.length - 1; i >= 0; i--) {
        if (!data.textWasQuoted[i] && data.text[i].match(/^[^@\s]+@[^@\s]+$/)) {
          data.address = data.text.splice(i, 1);
          data.textWasQuoted.splice(i, 1);
          break;
        }
      }
      let _regexHandler = /* @__PURE__ */ __name(function(address2) {
        if (!data.address.length) {
          data.address = [address2.trim()];
          return " ";
        } else {
          return address2;
        }
      }, "_regexHandler");
      if (!data.address.length) {
        for (i = data.text.length - 1; i >= 0; i--) {
          if (!data.textWasQuoted[i]) {
            data.text[i] = data.text[i].replace(/\s*\b[^@\s]+@[^\s]+\b\s*/, _regexHandler).trim();
            if (data.address.length) {
              break;
            }
          }
        }
      }
    }
    if (!data.text.length && data.comment.length) {
      data.text = data.comment;
      data.comment = [];
    }
    if (data.address.length > 1) {
      data.text = data.text.concat(data.address.splice(1));
    }
    data.text = data.text.join(" ");
    data.address = data.address.join(" ");
    if (!data.address && /^=\?[^=]+?=$/.test(data.text.trim())) {
      const decodedText = decodeWords(data.text);
      if (/<[^<>]+@[^<>]+>/.test(decodedText)) {
        const parsedSubAddresses = addressParser(decodedText);
        if (parsedSubAddresses && parsedSubAddresses.length) {
          return parsedSubAddresses;
        }
      }
      return [{ address: "", name: decodedText }];
    }
    address = {
      address: data.address || data.text || "",
      name: decodeWords(data.text || data.address || "")
    };
    if (address.address === address.name) {
      if ((address.address || "").match(/@/)) {
        address.name = "";
      } else {
        address.address = "";
      }
    }
    addresses.push(address);
  }
  return addresses;
}
__name(_handleAddress, "_handleAddress");
var Tokenizer = class {
  static {
    __name(this, "Tokenizer");
  }
  constructor(str) {
    this.str = (str || "").toString();
    this.operatorCurrent = "";
    this.operatorExpecting = "";
    this.node = null;
    this.escaped = false;
    this.list = [];
    this.operators = {
      '"': '"',
      "(": ")",
      "<": ">",
      ",": "",
      ":": ";",
      // Semicolons are not a legal delimiter per the RFC2822 grammar other
      // than for terminating a group, but they are also not valid for any
      // other use in this context.  Given that some mail clients have
      // historically allowed the semicolon as a delimiter equivalent to the
      // comma in their UI, it makes sense to treat them the same as a comma
      // when used outside of a group.
      ";": ""
    };
  }
  /**
   * Tokenizes the original input string
   *
   * @return {Array} An array of operator|text tokens
   */
  tokenize() {
    let list = [];
    for (let i = 0, len = this.str.length; i < len; i++) {
      let chr = this.str.charAt(i);
      let nextChr = i < len - 1 ? this.str.charAt(i + 1) : null;
      this.checkChar(chr, nextChr);
    }
    this.list.forEach((node) => {
      node.value = (node.value || "").toString().trim();
      if (node.value) {
        list.push(node);
      }
    });
    return list;
  }
  /**
   * Checks if a character is an operator or text and acts accordingly
   *
   * @param {String} chr Character from the address field
   */
  checkChar(chr, nextChr) {
    if (this.escaped) {
    } else if (chr === this.operatorExpecting) {
      this.node = {
        type: "operator",
        value: chr
      };
      if (nextChr && ![" ", "	", "\r", "\n", ",", ";"].includes(nextChr)) {
        this.node.noBreak = true;
      }
      this.list.push(this.node);
      this.node = null;
      this.operatorExpecting = "";
      this.escaped = false;
      return;
    } else if (!this.operatorExpecting && chr in this.operators) {
      this.node = {
        type: "operator",
        value: chr
      };
      this.list.push(this.node);
      this.node = null;
      this.operatorExpecting = this.operators[chr];
      this.escaped = false;
      return;
    } else if (this.operatorExpecting === '"' && chr === "\\") {
      this.escaped = true;
      return;
    }
    if (!this.node) {
      this.node = {
        type: "text",
        value: ""
      };
      this.list.push(this.node);
    }
    if (chr === "\n") {
      chr = " ";
    }
    if (chr.charCodeAt(0) >= 33 || [" ", "	"].includes(chr)) {
      this.node.value += chr;
    }
    this.escaped = false;
  }
};
var MAX_NESTED_GROUP_DEPTH = 50;
function addressParser(str, options) {
  options = options || {};
  let depth = options._depth || 0;
  if (depth > MAX_NESTED_GROUP_DEPTH) {
    return [];
  }
  let tokenizer = new Tokenizer(str);
  let tokens = tokenizer.tokenize();
  let addresses = [];
  let address = [];
  let parsedAddresses = [];
  tokens.forEach((token) => {
    if (token.type === "operator" && (token.value === "," || token.value === ";")) {
      if (address.length) {
        addresses.push(address);
      }
      address = [];
    } else {
      address.push(token);
    }
  });
  if (address.length) {
    addresses.push(address);
  }
  addresses.forEach((address2) => {
    address2 = _handleAddress(address2, depth);
    if (address2.length) {
      parsedAddresses = parsedAddresses.concat(address2);
    }
  });
  if (options.flatten) {
    let addresses2 = [];
    let walkAddressList = /* @__PURE__ */ __name((list) => {
      list.forEach((address2) => {
        if (address2.group) {
          return walkAddressList(address2.group);
        } else {
          addresses2.push(address2);
        }
      });
    }, "walkAddressList");
    walkAddressList(parsedAddresses);
    return addresses2;
  }
  return parsedAddresses;
}
__name(addressParser, "addressParser");
var address_parser_default = addressParser;

// node_modules/postal-mime/src/base64-encoder.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
function base64ArrayBuffer(arrayBuffer) {
  var base64 = "";
  var encodings = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var bytes = new Uint8Array(arrayBuffer);
  var byteLength = bytes.byteLength;
  var byteRemainder = byteLength % 3;
  var mainLength = byteLength - byteRemainder;
  var a, b, c, d;
  var chunk;
  for (var i = 0; i < mainLength; i = i + 3) {
    chunk = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
    a = (chunk & 16515072) >> 18;
    b = (chunk & 258048) >> 12;
    c = (chunk & 4032) >> 6;
    d = chunk & 63;
    base64 += encodings[a] + encodings[b] + encodings[c] + encodings[d];
  }
  if (byteRemainder == 1) {
    chunk = bytes[mainLength];
    a = (chunk & 252) >> 2;
    b = (chunk & 3) << 4;
    base64 += encodings[a] + encodings[b] + "==";
  } else if (byteRemainder == 2) {
    chunk = bytes[mainLength] << 8 | bytes[mainLength + 1];
    a = (chunk & 64512) >> 10;
    b = (chunk & 1008) >> 4;
    c = (chunk & 15) << 2;
    base64 += encodings[a] + encodings[b] + encodings[c] + "=";
  }
  return base64;
}
__name(base64ArrayBuffer, "base64ArrayBuffer");

// node_modules/postal-mime/src/postal-mime.js
var MAX_NESTING_DEPTH = 256;
var MAX_HEADERS_SIZE = 2 * 1024 * 1024;
var MAX_RFC822_NESTING_DEPTH = 10;
function toCamelCase(key) {
  return key.replace(/-(.)/g, (o, c) => c.toUpperCase());
}
__name(toCamelCase, "toCamelCase");
function parseLimitOption(value, defaultValue, name) {
  if (value === void 0 || value === null) {
    return defaultValue;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new TypeError(`${name} must be a non-negative integer`);
  }
  return value;
}
__name(parseLimitOption, "parseLimitOption");
var PostalMime = class _PostalMime {
  static {
    __name(this, "PostalMime");
  }
  // async so that an invalid option rejects the returned promise instead of throwing
  // synchronously, which would escape a `.catch()` chain
  static async parse(buf, options) {
    const parser = new _PostalMime(options);
    return parser.parse(buf);
  }
  // rfc822NestingDepth is internal state that nested parsers receive from their parent.
  // It is deliberately a separate argument rather than an option, so that forwarding a
  // caller supplied options object can not seed it and switch the recursion limit off.
  constructor(options, rfc822NestingDepth = 0) {
    this.options = options || {};
    this.mimeOptions = {
      maxNestingDepth: parseLimitOption(this.options.maxNestingDepth, MAX_NESTING_DEPTH, "maxNestingDepth"),
      maxHeadersSize: parseLimitOption(this.options.maxHeadersSize, MAX_HEADERS_SIZE, "maxHeadersSize")
    };
    this.maxRfc822NestingDepth = parseLimitOption(
      this.options.maxRfc822NestingDepth,
      MAX_RFC822_NESTING_DEPTH,
      "maxRfc822NestingDepth"
    );
    this.rfc822NestingDepth = rfc822NestingDepth;
    this.root = this.currentNode = new MimeNode({
      postalMime: this,
      ...this.mimeOptions
    });
    this.boundaries = [];
    this.textContent = {};
    this.attachments = [];
    this.attachmentEncoding = (this.options.attachmentEncoding || "").toString().replace(/[-_\s]/g, "").trim().toLowerCase() || "arraybuffer";
    this.started = false;
  }
  async finalize() {
    await this.root.finalize();
  }
  async processLine(line, isFinal) {
    let boundaries = this.boundaries;
    if (boundaries.length && line.length > 2 && line[0] === 45 && line[1] === 45) {
      for (let i = boundaries.length - 1; i >= 0; i--) {
        let boundary = boundaries[i];
        if (line.length < boundary.value.length + 2) {
          continue;
        }
        let boundaryMatches = true;
        for (let j = 0; j < boundary.value.length; j++) {
          if (line[j + 2] !== boundary.value[j]) {
            boundaryMatches = false;
            break;
          }
        }
        if (!boundaryMatches) {
          continue;
        }
        let boundaryEnd = boundary.value.length + 2;
        let isTerminator = false;
        if (line.length >= boundary.value.length + 4 && line[boundary.value.length + 2] === 45 && line[boundary.value.length + 3] === 45) {
          isTerminator = true;
          boundaryEnd = boundary.value.length + 4;
        }
        let hasValidTrailing = true;
        for (let j = boundaryEnd; j < line.length; j++) {
          if (line[j] !== 32 && line[j] !== 9) {
            hasValidTrailing = false;
            break;
          }
        }
        if (!hasValidTrailing) {
          continue;
        }
        if (isTerminator) {
          await boundary.node.finalize();
          this.currentNode = boundary.node.parentNode || this.root;
        } else {
          await boundary.node.finalizeChildNodes();
          this.currentNode = new MimeNode({
            postalMime: this,
            parentNode: boundary.node,
            parentMultipartType: boundary.node.contentType.multipart,
            ...this.mimeOptions
          });
        }
        if (isFinal) {
          return this.finalize();
        }
        return;
      }
    }
    this.currentNode.feed(line);
    if (isFinal) {
      return this.finalize();
    }
  }
  readLine() {
    let startPos = this.readPos;
    let endPos = this.readPos;
    while (this.readPos < this.av.length) {
      const c = this.av[this.readPos++];
      if (c !== 13 && c !== 10) {
        endPos = this.readPos;
      }
      if (c === 10) {
        return {
          bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
          done: this.readPos >= this.av.length
        };
      }
    }
    return {
      bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
      done: this.readPos >= this.av.length
    };
  }
  async processNodeTree() {
    let textContent = {};
    let textTypes = /* @__PURE__ */ new Set();
    let textMap = this.textMap = /* @__PURE__ */ new Map();
    let forceRfc822Attachments = this.forceRfc822Attachments();
    let walk = /* @__PURE__ */ __name(async (node, alternative, related) => {
      alternative = alternative || false;
      related = related || false;
      if (!node.contentType.multipart) {
        const inlineRfc822 = this.isInlineMessageRfc822(node) && !forceRfc822Attachments;
        const rfc822DepthExceeded = inlineRfc822 && this.rfc822NestingDepth >= this.maxRfc822NestingDepth;
        if (inlineRfc822 && !rfc822DepthExceeded) {
          const subParser = new _PostalMime(
            {
              // Only the limits are inherited. Options that decide how a part
              // is classified stay with the parser that was configured.
              ...this.mimeOptions,
              maxRfc822NestingDepth: this.maxRfc822NestingDepth,
              // attachments are encoded by the parent parser, keep raw buffers here
              attachmentEncoding: "arraybuffer"
            },
            this.rfc822NestingDepth + 1
          );
          node.subMessage = await subParser.parse(node.content);
          if (!textMap.has(node)) {
            textMap.set(node, {});
          }
          let textEntry = textMap.get(node);
          if (node.subMessage.text || !node.subMessage.html) {
            textEntry.plain = textEntry.plain || [];
            textEntry.plain.push({ type: "subMessage", value: node.subMessage });
            textTypes.add("plain");
          }
          if (node.subMessage.html) {
            textEntry.html = textEntry.html || [];
            textEntry.html.push({ type: "subMessage", value: node.subMessage });
            textTypes.add("html");
          }
          if (subParser.textMap) {
            subParser.textMap.forEach((subTextEntry, subTextNode) => {
              textMap.set(subTextNode, subTextEntry);
            });
          }
          for (let attachment of node.subMessage.attachments || []) {
            this.attachments.push(attachment);
          }
        } else if (this.isInlineTextNode(node)) {
          let textType = node.contentType.parsed.value.substr(node.contentType.parsed.value.indexOf("/") + 1);
          let selectorNode = alternative || node;
          if (!textMap.has(selectorNode)) {
            textMap.set(selectorNode, {});
          }
          let textEntry = textMap.get(selectorNode);
          textEntry[textType] = textEntry[textType] || [];
          textEntry[textType].push({ type: "text", value: node.getTextContent() });
          textTypes.add(textType);
        } else if (node.content) {
          const filename = node.contentDisposition?.parsed?.params?.filename || node.contentType.parsed.params.name || null;
          const attachment = {
            filename: filename ? decodeWords(filename) : null,
            mimeType: node.contentType.parsed.value,
            disposition: node.contentDisposition?.parsed?.value || null
          };
          if (related && node.contentId && !rfc822DepthExceeded) {
            attachment.related = true;
          }
          if (rfc822DepthExceeded) {
            attachment.rfc822DepthExceeded = true;
          }
          if (node.contentDescription) {
            attachment.description = node.contentDescription;
          }
          if (node.contentId) {
            attachment.contentId = node.contentId;
          }
          switch (node.contentType.parsed.value) {
            // Special handling for calendar events
            case "text/calendar":
            case "application/ics": {
              if (node.contentType.parsed.params.method) {
                attachment.method = node.contentType.parsed.params.method.toString().toUpperCase().trim();
              }
              const decodedText = node.getTextContent().replace(/\r?\n/g, "\n").replace(/\n*$/, "\n");
              attachment.content = textEncoder.encode(decodedText);
              break;
            }
            // Regular attachments
            default:
              attachment.content = node.content;
          }
          this.attachments.push(attachment);
        }
      } else if (node.contentType.multipart === "alternative") {
        alternative = node;
      } else if (node.contentType.multipart === "related") {
        related = node;
      }
      for (let childNode of node.childNodes) {
        await walk(childNode, alternative, related);
      }
    }, "walk");
    await walk(this.root, false, false);
    textMap.forEach((mapEntry) => {
      textTypes.forEach((textType) => {
        if (!textContent[textType]) {
          textContent[textType] = [];
        }
        if (mapEntry[textType]) {
          mapEntry[textType].forEach((textEntry) => {
            switch (textEntry.type) {
              case "text":
                textContent[textType].push(textEntry.value);
                break;
              case "subMessage":
                {
                  switch (textType) {
                    case "html":
                      textContent[textType].push(formatHtmlHeader(textEntry.value));
                      break;
                    case "plain":
                      textContent[textType].push(formatTextHeader(textEntry.value));
                      break;
                  }
                }
                break;
            }
          });
        } else {
          let alternativeType;
          switch (textType) {
            case "html":
              alternativeType = "plain";
              break;
            case "plain":
              alternativeType = "html";
              break;
          }
          (mapEntry[alternativeType] || []).forEach((textEntry) => {
            switch (textEntry.type) {
              case "text":
                switch (textType) {
                  case "html":
                    textContent[textType].push(textToHtml(textEntry.value));
                    break;
                  case "plain":
                    textContent[textType].push(htmlToText(textEntry.value));
                    break;
                }
                break;
              case "subMessage":
                {
                  switch (textType) {
                    case "html":
                      textContent[textType].push(formatHtmlHeader(textEntry.value));
                      break;
                    case "plain":
                      textContent[textType].push(formatTextHeader(textEntry.value));
                      break;
                  }
                }
                break;
            }
          });
        }
      });
    });
    Object.keys(textContent).forEach((textType) => {
      textContent[textType] = textContent[textType].join("\n");
    });
    this.textContent = textContent;
  }
  isInlineTextNode(node) {
    if (node.contentDisposition?.parsed?.value === "attachment") {
      return false;
    }
    switch (node.contentType.parsed?.value) {
      case "text/html":
      case "text/plain":
        return true;
      case "text/calendar":
      case "text/csv":
      default:
        return false;
    }
  }
  isInlineMessageRfc822(node) {
    if (node.contentType.parsed?.value !== "message/rfc822") {
      return false;
    }
    let disposition = node.contentDisposition?.parsed?.value || (this.options.rfc822Attachments ? "attachment" : "inline");
    return disposition === "inline";
  }
  // Check if this is a specially crafted report email where message/rfc822 content should not be inlined
  forceRfc822Attachments() {
    if (this.options.forceRfc822Attachments) {
      return true;
    }
    let forceRfc822Attachments = false;
    let walk = /* @__PURE__ */ __name((node) => {
      if (!node.contentType.multipart) {
        if (node.contentType.parsed && ["message/delivery-status", "message/feedback-report"].includes(node.contentType.parsed.value)) {
          forceRfc822Attachments = true;
        }
      }
      for (let childNode of node.childNodes) {
        walk(childNode);
      }
    }, "walk");
    walk(this.root);
    return forceRfc822Attachments;
  }
  async resolveStream(stream) {
    let chunkLen = 0;
    let chunks = [];
    const reader = stream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      chunks.push(value);
      chunkLen += value.length;
    }
    const result = new Uint8Array(chunkLen);
    let chunkPointer = 0;
    for (let chunk of chunks) {
      result.set(chunk, chunkPointer);
      chunkPointer += chunk.length;
    }
    return result;
  }
  async parse(buf) {
    if (this.started) {
      throw new Error("Can not reuse parser, create a new PostalMime object");
    }
    this.started = true;
    if (buf && typeof buf.getReader === "function") {
      buf = await this.resolveStream(buf);
    }
    buf = buf || new ArrayBuffer(0);
    if (typeof buf === "string") {
      buf = textEncoder.encode(buf);
    }
    if (buf instanceof Blob || Object.prototype.toString.call(buf) === "[object Blob]") {
      buf = await blobToArrayBuffer(buf);
    }
    if (buf.buffer instanceof ArrayBuffer) {
      buf = new Uint8Array(buf).buffer;
    }
    this.buf = buf;
    this.av = new Uint8Array(buf);
    this.readPos = 0;
    while (this.readPos < this.av.length) {
      const line = this.readLine();
      await this.processLine(line.bytes, line.done);
    }
    await this.processNodeTree();
    const message = {
      headers: this.root.headers.map((entry) => ({ key: entry.key, originalKey: entry.originalKey, value: entry.value })).reverse()
    };
    for (const key of ["from", "sender"]) {
      const addressHeader = this.root.headers.find((line) => line.key === key);
      if (addressHeader && addressHeader.value) {
        const addresses = address_parser_default(addressHeader.value);
        if (addresses && addresses.length) {
          message[key] = addresses[0];
        }
      }
    }
    for (const key of ["delivered-to", "return-path"]) {
      const addressHeader = this.root.headers.find((line) => line.key === key);
      if (addressHeader && addressHeader.value) {
        const addresses = address_parser_default(addressHeader.value);
        if (addresses && addresses.length && addresses[0].address) {
          const camelKey = toCamelCase(key);
          message[camelKey] = addresses[0].address;
        }
      }
    }
    for (const key of ["to", "cc", "bcc", "reply-to"]) {
      const addressHeaders = this.root.headers.filter((line) => line.key === key);
      let addresses = [];
      addressHeaders.filter((entry) => entry && entry.value).map((entry) => address_parser_default(entry.value)).forEach((parsed) => addresses = addresses.concat(parsed || []));
      if (addresses && addresses.length) {
        const camelKey = toCamelCase(key);
        message[camelKey] = addresses;
      }
    }
    for (const key of ["subject", "message-id", "in-reply-to", "references"]) {
      const header2 = this.root.headers.find((line) => line.key === key);
      if (header2 && header2.value) {
        const camelKey = toCamelCase(key);
        message[camelKey] = decodeWords(header2.value);
      }
    }
    let dateHeader = this.root.headers.find((line) => line.key === "date");
    if (dateHeader) {
      let date = new Date(dateHeader.value);
      if (date.toString() === "Invalid Date") {
        date = dateHeader.value;
      } else {
        date = date.toISOString();
      }
      message.date = date;
    }
    if (this.textContent?.html) {
      message.html = this.textContent.html;
    }
    if (this.textContent?.plain) {
      message.text = this.textContent.plain;
    }
    message.attachments = this.attachments;
    message.headerLines = (this.root.rawHeaderLines || []).slice().reverse();
    switch (this.attachmentEncoding) {
      case "arraybuffer":
        break;
      case "base64":
        for (let attachment of message.attachments || []) {
          if (attachment?.content) {
            attachment.content = base64ArrayBuffer(attachment.content);
            attachment.encoding = "base64";
          }
        }
        break;
      case "utf8":
        let attachmentDecoder = new TextDecoder("utf8");
        for (let attachment of message.attachments || []) {
          if (attachment?.content) {
            attachment.content = attachmentDecoder.decode(attachment.content);
            attachment.encoding = "utf8";
          }
        }
        break;
      default:
        throw new Error("Unknown attachment encoding");
    }
    return message;
  }
};

// node_modules/resend/dist/index.mjs
var import_standardwebhooks = __toESM(require_dist(), 1);
var version2 = "6.41.0";
function buildPaginationUrl(base, options) {
  const queryString = buildPaginationQuery(options);
  return queryString ? `${base}?${queryString}` : base;
}
__name(buildPaginationUrl, "buildPaginationUrl");
function buildPaginationQuery(options) {
  const searchParams = new URLSearchParams();
  if (options.limit !== void 0) searchParams.set("limit", options.limit.toString());
  if ("after" in options && options.after !== void 0) searchParams.set("after", options.after);
  if ("before" in options && options.before !== void 0) searchParams.set("before", options.before);
  return searchParams.toString();
}
__name(buildPaginationQuery, "buildPaginationQuery");
var ApiKeys = class {
  static {
    __name(this, "ApiKeys");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/api-keys", payload, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/api-keys", options);
    return await this.resend.get(url2, requestOptions);
  }
  async update(id, payload, requestOptions = {}) {
    return await this.resend.patch(`/api-keys/${id}`, payload, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/api-keys/${id}`, void 0, requestOptions);
  }
};
var AutomationRuns = class {
  static {
    __name(this, "AutomationRuns");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async get(options, requestOptions = {}) {
    return await this.resend.get(`/automations/${options.automationId}/runs/${options.runId}`, requestOptions);
  }
  async list(options, requestOptions = {}) {
    const queryString = buildPaginationQuery(options);
    const searchParams = new URLSearchParams(queryString);
    if (options.status) {
      const statusValue = Array.isArray(options.status) ? options.status.join(",") : options.status;
      searchParams.set("status", statusValue);
    }
    const qs = searchParams.toString();
    const url2 = qs ? `/automations/${options.automationId}/runs?${qs}` : `/automations/${options.automationId}/runs`;
    return await this.resend.get(url2, requestOptions);
  }
  async cancel(options, requestOptions = {}) {
    return await this.resend.post(`/automations/${options.automationId}/runs/${options.runId}/cancel`, void 0, requestOptions);
  }
};
var TRIGGER_FIELDS = { eventName: "event_name" };
var SEND_EMAIL_FIELDS = {
  template: "template",
  subject: "subject",
  from: "from",
  replyTo: "reply_to",
  topicId: "topic_id"
};
var WAIT_FOR_EVENT_FIELDS = {
  eventName: "event_name",
  timeout: "timeout",
  filterRule: "filter_rule"
};
var CONTACT_UPDATE_FIELDS = {
  firstName: "first_name",
  lastName: "last_name",
  unsubscribed: "unsubscribed",
  properties: "properties"
};
var ADD_TO_SEGMENT_FIELDS = { segmentId: "segment_id" };
function renameFields(config2, fields2) {
  const result = {};
  for (const sdkField of Object.keys(fields2)) result[fields2[sdkField]] = config2[sdkField];
  return result;
}
__name(renameFields, "renameFields");
function parseStepConfig(step) {
  switch (step.type) {
    case "trigger":
      return {
        key: step.key,
        type: step.type,
        config: renameFields(step.config, TRIGGER_FIELDS)
      };
    case "delay":
      return {
        key: step.key,
        type: step.type,
        config: step.config
      };
    case "send_email":
      return {
        key: step.key,
        type: step.type,
        config: renameFields(step.config, SEND_EMAIL_FIELDS)
      };
    case "wait_for_event":
      return {
        key: step.key,
        type: step.type,
        config: renameFields(step.config, WAIT_FOR_EVENT_FIELDS)
      };
    case "condition":
      return {
        key: step.key,
        type: step.type,
        config: step.config
      };
    case "contact_update":
      return {
        key: step.key,
        type: step.type,
        config: renameFields(step.config, CONTACT_UPDATE_FIELDS)
      };
    case "contact_delete":
      return {
        key: step.key,
        type: step.type,
        config: step.config
      };
    case "add_to_segment":
      return {
        key: step.key,
        type: step.type,
        config: renameFields(step.config, ADD_TO_SEGMENT_FIELDS)
      };
  }
}
__name(parseStepConfig, "parseStepConfig");
function parseConnection(connection) {
  return {
    from: connection.from,
    to: connection.to,
    type: connection.type
  };
}
__name(parseConnection, "parseConnection");
function parseAutomationToApiOptions(automation) {
  return {
    name: automation.name,
    status: automation.status,
    steps: automation.steps.map(parseStepConfig),
    connections: automation.connections.map(parseConnection)
  };
}
__name(parseAutomationToApiOptions, "parseAutomationToApiOptions");
function parseEventToApiOptions(event) {
  return {
    event: event.event,
    contact_id: event.contactId,
    email: event.email,
    payload: event.payload
  };
}
__name(parseEventToApiOptions, "parseEventToApiOptions");
var Automations = class {
  static {
    __name(this, "Automations");
  }
  constructor(resend) {
    this.resend = resend;
    this.runs = new AutomationRuns(this.resend);
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/automations", parseAutomationToApiOptions(payload), requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const params = [buildPaginationQuery(options)];
    if (options.status) params.push(`status=${encodeURIComponent(options.status)}`);
    const qs = params.filter(Boolean).join("&");
    const url2 = qs ? `/automations?${qs}` : "/automations";
    return await this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/automations/${id}`, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/automations/${id}`, void 0, requestOptions);
  }
  async update(id, payload, requestOptions = {}) {
    const apiPayload = {};
    if (payload.name !== void 0) apiPayload.name = payload.name;
    if (payload.status !== void 0) apiPayload.status = payload.status;
    if (payload.steps !== void 0) apiPayload.steps = payload.steps.map(parseStepConfig);
    if (payload.connections !== void 0) apiPayload.connections = payload.connections.map(parseConnection);
    return await this.resend.patch(`/automations/${id}`, apiPayload, requestOptions);
  }
  async duplicate(id, requestOptions = {}) {
    return await this.resend.post(`/automations/${id}/duplicate`, void 0, requestOptions);
  }
  async stop(id, requestOptions = {}) {
    return await this.resend.post(`/automations/${id}/stop`, void 0, requestOptions);
  }
};
function encodeBase643(bytes) {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary);
}
__name(encodeBase643, "encodeBase64");
function parseAttachmentContent(content) {
  if (ArrayBuffer.isView(content)) return encodeBase643(new Uint8Array(content.buffer, content.byteOffset, content.byteLength));
  if (content instanceof ArrayBuffer) return encodeBase643(new Uint8Array(content));
  return content;
}
__name(parseAttachmentContent, "parseAttachmentContent");
function parseAttachments(attachments) {
  return attachments?.map((attachment) => ({
    content: parseAttachmentContent(attachment.content),
    filename: attachment.filename,
    path: attachment.path,
    content_type: attachment.contentType,
    content_id: attachment.contentId
  }));
}
__name(parseAttachments, "parseAttachments");
function parseEmailToApiOptions(email) {
  return {
    attachments: parseAttachments(email.attachments),
    bcc: email.bcc,
    cc: email.cc,
    from: email.from,
    headers: email.headers,
    html: email.html,
    reply_to: email.replyTo,
    scheduled_at: email.scheduledAt,
    subject: email.subject,
    tags: email.tags,
    text: email.text,
    to: email.to,
    template: email.template ? {
      id: email.template.id,
      variables: email.template.variables
    } : void 0,
    topic_id: email.topicId
  };
}
__name(parseEmailToApiOptions, "parseEmailToApiOptions");
async function render(node) {
  let render2;
  try {
    ({ render: render2 } = await import("@react-email/render"));
  } catch {
    throw new Error("Failed to render React component. Make sure to install `@react-email/render` or `@react-email/components`.");
  }
  return render2(node);
}
__name(render, "render");
var Batch$1 = class {
  static {
    __name(this, "Batch$1");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async send(payload, requestOptions) {
    return this.create(payload, requestOptions);
  }
  async create(payload, requestOptions) {
    const emails = [];
    for (const email of payload) {
      const body2 = { ...email };
      if (body2.react) {
        body2.html = await render(body2.react);
        body2.react = void 0;
      }
      emails.push(parseEmailToApiOptions(body2));
    }
    const headers = new Headers({ "x-batch-validation": requestOptions?.batchValidation ?? "strict" });
    for (const [key, value] of new Headers(requestOptions?.headers || void 0)) headers.set(key, value);
    return await this.resend.post("/emails/batch", emails, {
      ...requestOptions,
      headers
    });
  }
};
var Broadcasts = class {
  static {
    __name(this, "Broadcasts");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    const html = payload.react ? await render(payload.react) : payload.html;
    return await this.resend.post("/broadcasts", {
      name: payload.name,
      segment_id: payload.segmentId,
      audience_id: payload.audienceId,
      preview_text: payload.previewText,
      from: payload.from,
      html,
      reply_to: payload.replyTo,
      subject: payload.subject,
      text: payload.text,
      topic_id: payload.topicId,
      send: payload.send,
      scheduled_at: payload.scheduledAt
    }, requestOptions);
  }
  async send(id, payload, requestOptions = {}) {
    return await this.resend.post(`/broadcasts/${id}/send`, { scheduled_at: payload?.scheduledAt }, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/broadcasts", options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/broadcasts/${id}`, requestOptions);
  }
  async recipients(id, options, requestOptions = {}) {
    const url2 = `/broadcasts/${id}/recipients?${buildRecipientsQuery(options)}`;
    return await this.resend.get(url2, requestOptions);
  }
  async clickedLinks(id, options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl(`/broadcasts/${id}/clicked-links`, options);
    return await this.resend.get(url2, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/broadcasts/${id}`, void 0, requestOptions);
  }
  async cancel(id, requestOptions = {}) {
    return await this.resend.post(`/broadcasts/${id}/cancel`, void 0, requestOptions);
  }
  async duplicate(id, requestOptions = {}) {
    return await this.resend.post(`/broadcasts/${id}/duplicate`, void 0, requestOptions);
  }
  async update(id, payload, requestOptions = {}) {
    const html = payload.react ? await render(payload.react) : payload.html;
    return await this.resend.patch(`/broadcasts/${id}`, {
      name: payload.name,
      segment_id: payload.segmentId,
      audience_id: payload.audienceId,
      from: payload.from,
      html,
      text: payload.text,
      subject: payload.subject,
      reply_to: payload.replyTo,
      preview_text: payload.previewText,
      topic_id: payload.topicId
    }, requestOptions);
  }
};
function buildRecipientsQuery(options) {
  const { type, email, bounceType, ...pagination } = options;
  const searchParams = new URLSearchParams(buildPaginationQuery(pagination));
  searchParams.set("type", type);
  if (email !== void 0) searchParams.set("email", email);
  if (bounceType !== void 0) searchParams.set("bounce_type", bounceType);
  return searchParams.toString();
}
__name(buildRecipientsQuery, "buildRecipientsQuery");
var DOT_SEGMENT = /^(?:\.|%2e){1,2}$/i;
function stripIgnoredCharacters(requestPath) {
  let path = requestPath.replace(/[\t\n\r]/g, "");
  while (path.length > 0 && path.charCodeAt(path.length - 1) <= 32) path = path.slice(0, -1);
  return path;
}
__name(stripIgnoredCharacters, "stripIgnoredCharacters");
function hasDotSegment(requestPath) {
  const [pathname] = stripIgnoredCharacters(requestPath).split(/[?#]/);
  return pathname.split(/[\\/]/).some((segment) => DOT_SEGMENT.test(segment));
}
__name(hasDotSegment, "hasDotSegment");
function parseContactPropertyFromApi(contactProperty) {
  return {
    id: contactProperty.id,
    key: contactProperty.key,
    createdAt: contactProperty.created_at,
    type: contactProperty.type,
    fallbackValue: contactProperty.fallback_value
  };
}
__name(parseContactPropertyFromApi, "parseContactPropertyFromApi");
function parseContactPropertyToApiOptions(contactProperty) {
  if ("key" in contactProperty) return {
    key: contactProperty.key,
    type: contactProperty.type,
    fallback_value: contactProperty.fallbackValue
  };
  return { fallback_value: contactProperty.fallbackValue };
}
__name(parseContactPropertyToApiOptions, "parseContactPropertyToApiOptions");
var ContactProperties = class {
  static {
    __name(this, "ContactProperties");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(options, requestOptions = {}) {
    const apiOptions = parseContactPropertyToApiOptions(options);
    return await this.resend.post("/contact-properties", apiOptions, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/contact-properties", options);
    const response = await this.resend.get(url2, requestOptions);
    if (response.data) return {
      data: {
        ...response.data,
        data: response.data.data.map((apiContactProperty) => parseContactPropertyFromApi(apiContactProperty))
      },
      headers: response.headers,
      error: null
    };
    return response;
  }
  async get(id, requestOptions = {}) {
    if (!id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const response = await this.resend.get(`/contact-properties/${id}`, requestOptions);
    if (response.data) return {
      data: {
        object: "contact_property",
        ...parseContactPropertyFromApi(response.data)
      },
      headers: response.headers,
      error: null
    };
    return response;
  }
  async update(payload, requestOptions = {}) {
    if (!payload.id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const apiOptions = parseContactPropertyToApiOptions(payload);
    return await this.resend.patch(`/contact-properties/${payload.id}`, apiOptions, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    if (!id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    return await this.resend.delete(`/contact-properties/${id}`, void 0, requestOptions);
  }
};
var ContactImports = class {
  static {
    __name(this, "ContactImports");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    const formData = this.buildCreateFormData(payload);
    return this.resend.post("/contacts/imports", formData, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const searchParams = new URLSearchParams(buildPaginationQuery(options));
    if (options.status !== void 0) searchParams.set("status", options.status);
    const queryString = searchParams.toString();
    const url2 = queryString ? `/contacts/imports?${queryString}` : "/contacts/imports";
    return this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return this.resend.get(`/contacts/imports/${id}`, requestOptions);
  }
  buildCreateFormData(payload) {
    const formData = new FormData();
    formData.append("file", payload.file);
    this.appendField(formData, "column_map", this.buildColumnMap(payload.columnMap ?? null));
    this.appendField(formData, "on_conflict", payload.onConflict ?? null);
    this.appendField(formData, "segments", payload.segments ?? null);
    this.appendField(formData, "topics", payload.topics ?? null);
    return formData;
  }
  buildColumnMap(columnMap) {
    if (columnMap === null) return null;
    return {
      email: columnMap.email,
      first_name: columnMap.firstName,
      last_name: columnMap.lastName,
      unsubscribed: columnMap.unsubscribed,
      properties: columnMap.properties
    };
  }
  appendField(formData, name, value) {
    if (value === null) return;
    formData.append(name, typeof value === "string" ? value : JSON.stringify(value));
  }
};
var ContactSegments = class {
  static {
    __name(this, "ContactSegments");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options, requestOptions = {}) {
    if (!options.contactId && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const url2 = buildPaginationUrl(`/contacts/${options.email ? options.email : options.contactId}/segments`, options);
    return await this.resend.get(url2, requestOptions);
  }
  async add(options, requestOptions = {}) {
    if (!options.contactId && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const identifier = options.email ? options.email : options.contactId;
    return this.resend.post(`/contacts/${identifier}/segments/${options.segmentId}`, void 0, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    if (!options.contactId && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const identifier = options.email ? options.email : options.contactId;
    return this.resend.delete(`/contacts/${identifier}/segments/${options.segmentId}`, void 0, requestOptions);
  }
};
var ContactTopics = class {
  static {
    __name(this, "ContactTopics");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async update(payload, requestOptions = {}) {
    if (!payload.id && !payload.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const identifier = payload.email ? payload.email : payload.id;
    return this.resend.patch(`/contacts/${identifier}/topics`, payload.topics, requestOptions);
  }
  async list(options, requestOptions = {}) {
    if (!options.id && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    const url2 = buildPaginationUrl(`/contacts/${options.email ? options.email : options.id}/topics`, options);
    return this.resend.get(url2, requestOptions);
  }
};
function isLegacyCreateContactOptions(payload) {
  return "audienceId" in payload && Boolean(payload.audienceId);
}
__name(isLegacyCreateContactOptions, "isLegacyCreateContactOptions");
var Contacts = class {
  static {
    __name(this, "Contacts");
  }
  constructor(resend) {
    this.resend = resend;
    this.imports = new ContactImports(this.resend);
    this.topics = new ContactTopics(this.resend);
    this.segments = new ContactSegments(this.resend);
  }
  async create(payload, requestOptions = {}) {
    if (isLegacyCreateContactOptions(payload)) {
      if ("segments" in payload || "topics" in payload) return {
        data: null,
        headers: null,
        error: {
          message: "`audienceId` is deprecated, and cannot be used together with `segments` or `topics`. Use `segments` instead to add one or more segments to the new contact.",
          statusCode: null,
          name: "invalid_parameter"
        }
      };
      return await this.resend.post(`/audiences/${payload.audienceId}/contacts`, {
        unsubscribed: payload.unsubscribed,
        email: payload.email,
        first_name: payload.firstName,
        last_name: payload.lastName,
        properties: payload.properties
      }, requestOptions);
    }
    return await this.resend.post("/contacts", {
      unsubscribed: payload.unsubscribed,
      email: payload.email,
      first_name: payload.firstName,
      last_name: payload.lastName,
      properties: payload.properties,
      segments: payload.segments,
      topics: payload.topics
    }, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const segmentId = options.segmentId ?? options.audienceId;
    if (!segmentId) {
      const url3 = buildPaginationUrl("/contacts", options);
      return await this.resend.get(url3, requestOptions);
    }
    const url2 = buildPaginationUrl(`/segments/${segmentId}/contacts`, options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(options, requestOptions = {}) {
    if (typeof options === "string") return this.resend.get(`/contacts/${options}`, requestOptions);
    if (!options.id && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    if (!options.audienceId) return this.resend.get(`/contacts/${options?.email ? options?.email : options?.id}`, requestOptions);
    return this.resend.get(`/audiences/${options.audienceId}/contacts/${options?.email ? options?.email : options?.id}`, requestOptions);
  }
  async update(options, requestOptions = {}) {
    if (!options.id && !options.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    if (!options.audienceId) return await this.resend.patch(`/contacts/${options?.email ? options?.email : options?.id}`, {
      unsubscribed: options.unsubscribed,
      first_name: options.firstName,
      last_name: options.lastName,
      properties: options.properties
    }, requestOptions);
    return await this.resend.patch(`/audiences/${options.audienceId}/contacts/${options?.email ? options?.email : options?.id}`, {
      unsubscribed: options.unsubscribed,
      first_name: options.firstName,
      last_name: options.lastName,
      properties: options.properties
    }, requestOptions);
  }
  async remove(payload, requestOptions = {}) {
    if (typeof payload === "string") return this.resend.delete(`/contacts/${payload}`, void 0, requestOptions);
    if (!payload.id && !payload.email) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` or `email` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    if (!payload.audienceId) return this.resend.delete(`/contacts/${payload?.email ? payload?.email : payload?.id}`, void 0, requestOptions);
    return this.resend.delete(`/audiences/${payload.audienceId}/contacts/${payload?.email ? payload?.email : payload?.id}`, void 0, requestOptions);
  }
};
function parseDomainToApiOptions(domain2) {
  return {
    name: domain2.name,
    region: domain2.region,
    custom_return_path: domain2.customReturnPath,
    capabilities: domain2.capabilities,
    open_tracking: domain2.openTracking,
    click_tracking: domain2.clickTracking,
    tls: domain2.tls,
    tracking_subdomain: domain2.trackingSubdomain
  };
}
__name(parseDomainToApiOptions, "parseDomainToApiOptions");
var DomainClaims = class {
  static {
    __name(this, "DomainClaims");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/domains/claim", {
      name: payload.name,
      region: payload.region,
      custom_return_path: payload.customReturnPath,
      open_tracking: payload.openTracking,
      click_tracking: payload.clickTracking,
      tracking_subdomain: payload.trackingSubdomain
    }, requestOptions);
  }
  async get(domainId, requestOptions = {}) {
    return await this.resend.get(`/domains/${domainId}/claim`, requestOptions);
  }
  async verify(domainId, requestOptions = {}) {
    return await this.resend.post(`/domains/${domainId}/claim/verify`, void 0, requestOptions);
  }
};
var Forge = class {
  static {
    __name(this, "Forge");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async enable(payload, requestOptions = {}) {
    return await this.resend.post(`/domains/${payload.id}/forge`, { custom_return_path: payload.customReturnPath }, requestOptions);
  }
};
var Domains = class {
  static {
    __name(this, "Domains");
  }
  constructor(resend) {
    this.resend = resend;
    this.claims = new DomainClaims(this.resend);
    this.forge = new Forge(this.resend);
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/domains", parseDomainToApiOptions(payload), requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/domains", options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/domains/${id}`, requestOptions);
  }
  async update(payload, requestOptions = {}) {
    return await this.resend.patch(`/domains/${payload.id}`, {
      click_tracking: payload.clickTracking,
      open_tracking: payload.openTracking,
      tls: payload.tls,
      capabilities: payload.capabilities,
      tracking_subdomain: payload.trackingSubdomain
    }, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/domains/${id}`, void 0, requestOptions);
  }
  async verify(id, options = {}) {
    const { scope, ...requestOptions } = options;
    return await this.resend.post(`/domains/${id}/verify`, scope ? { scope } : void 0, requestOptions);
  }
};
var Attachments$1 = class {
  static {
    __name(this, "Attachments$1");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async get(options, requestOptions = {}) {
    const { emailId, id } = options;
    return await this.resend.get(`/emails/${emailId}/attachments/${id}`, requestOptions);
  }
  async list(options, requestOptions = {}) {
    const { emailId } = options;
    const url2 = buildPaginationUrl(`/emails/${emailId}/attachments`, options);
    return await this.resend.get(url2, requestOptions);
  }
};
function buildQueryUrl(base, params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === void 0) continue;
    searchParams.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const queryString = searchParams.toString();
  return queryString ? `${base}?${queryString}` : base;
}
__name(buildQueryUrl, "buildQueryUrl");
var Attachments = class {
  static {
    __name(this, "Attachments");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async get(options, requestOptions = {}) {
    const { emailId, id } = options;
    return await this.resend.get(`/emails/receiving/${emailId}/attachments/${id}`, requestOptions);
  }
  async list(options, requestOptions = {}) {
    const { emailId } = options;
    const url2 = buildPaginationUrl(`/emails/receiving/${emailId}/attachments`, options);
    return await this.resend.get(url2, requestOptions);
  }
};
var Receiving = class {
  static {
    __name(this, "Receiving");
  }
  constructor(resend) {
    this.resend = resend;
    this.attachments = new Attachments(resend);
  }
  async get(id, options = {}, requestOptions = {}) {
    const searchParams = new URLSearchParams();
    if (options.html_format !== void 0) searchParams.set("html_format", options.html_format);
    const queryString = searchParams.toString();
    const path = queryString ? `/emails/receiving/${id}?${queryString}` : `/emails/receiving/${id}`;
    return await this.resend.get(path, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const { to, startDate, endDate, limit } = options;
    const url2 = buildQueryUrl("/emails/receiving", {
      to,
      start_date: startDate,
      end_date: endDate,
      limit,
      after: "after" in options ? options.after : void 0,
      before: "before" in options ? options.before : void 0
    });
    return await this.resend.get(url2, requestOptions);
  }
  async forward(options, requestOptions = {}) {
    const { emailId, to, from } = options;
    const passthrough = options.passthrough !== false;
    const emailResponse = await this.get(emailId, {}, { signal: requestOptions.signal });
    if (emailResponse.error) return {
      data: null,
      error: emailResponse.error,
      headers: emailResponse.headers
    };
    const email = emailResponse.data;
    const originalSubject = email.subject || "(no subject)";
    if (passthrough) return this.forwardPassthrough(email, {
      to,
      from,
      subject: originalSubject
    }, requestOptions);
    const forwardSubject = originalSubject.startsWith("Fwd:") ? originalSubject : `Fwd: ${originalSubject}`;
    return this.forwardWrapped(email, {
      to,
      from,
      subject: forwardSubject,
      text: "text" in options ? options.text : void 0,
      html: "html" in options ? options.html : void 0
    }, requestOptions);
  }
  async forwardPassthrough(email, options, requestOptions) {
    const { to, from, subject } = options;
    if (!email.raw?.download_url) return {
      data: null,
      error: {
        name: "validation_error",
        message: "Raw email content is not available for this email",
        statusCode: 400
      },
      headers: null
    };
    const raw2 = await this.downloadRaw(email.raw.download_url, requestOptions.signal);
    if (raw2.error) return {
      data: null,
      error: raw2.error,
      headers: null
    };
    const parsed = await PostalMime.parse(raw2.content, { attachmentEncoding: "base64" });
    const attachments = parsed.attachments.map((attachment) => {
      const contentId = attachment.contentId ? attachment.contentId.replace(/^<|>$/g, "") : void 0;
      return {
        filename: attachment.filename,
        content: attachment.content.toString(),
        content_type: attachment.mimeType,
        content_id: contentId || void 0
      };
    });
    return await this.resend.post("/emails", {
      from,
      to,
      subject,
      text: parsed.text || void 0,
      html: parsed.html || void 0,
      attachments: attachments.length > 0 ? attachments : void 0
    }, requestOptions);
  }
  async forwardWrapped(email, options, requestOptions) {
    const { to, from, subject, text: text2, html } = options;
    if (!email.raw?.download_url) return {
      data: null,
      error: {
        name: "validation_error",
        message: "Raw email content is not available for this email",
        statusCode: 400
      },
      headers: null
    };
    const raw2 = await this.downloadRaw(email.raw.download_url, requestOptions.signal);
    if (raw2.error) return {
      data: null,
      error: raw2.error,
      headers: null
    };
    return await this.resend.post("/emails", {
      from,
      to,
      subject,
      text: text2,
      html,
      attachments: [{
        filename: "forwarded_message.eml",
        content: encodeBase643(new Uint8Array(raw2.content)),
        content_type: "message/rfc822"
      }]
    }, requestOptions);
  }
  async downloadRaw(url2, signal) {
    try {
      const response = await fetch(url2, { signal });
      if (!response.ok) return {
        content: null,
        error: {
          name: "application_error",
          message: "Failed to download raw email content",
          statusCode: response.status
        }
      };
      return {
        content: await response.arrayBuffer(),
        error: null
      };
    } catch {
      return {
        content: null,
        error: {
          name: "application_error",
          message: "Failed to download raw email content",
          statusCode: null
        }
      };
    }
  }
};
var Emails = class {
  static {
    __name(this, "Emails");
  }
  constructor(resend) {
    this.resend = resend;
    this.attachments = new Attachments$1(resend);
    this.receiving = new Receiving(resend);
  }
  async send(payload, requestOptions = {}) {
    return this.create(payload, requestOptions);
  }
  async create(payload, requestOptions = {}) {
    const body2 = { ...payload };
    if (payload.react) body2.html = await render(payload.react);
    return await this.resend.post("/emails", parseEmailToApiOptions(body2), requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/emails/${id}`, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/emails", options);
    return await this.resend.get(url2, requestOptions);
  }
  async update(payload, requestOptions = {}) {
    return await this.resend.patch(`/emails/${payload.id}`, { scheduled_at: payload.scheduledAt }, requestOptions);
  }
  async cancel(id, requestOptions = {}) {
    return await this.resend.post(`/emails/${id}/cancel`, void 0, requestOptions);
  }
  async share(id, payload, requestOptions = {}) {
    return await this.resend.post(`/emails/${id}/share`, { expires_in: payload?.expiresIn }, requestOptions);
  }
  async metrics(options = {}, requestOptions = {}) {
    const queryString = buildMetricsQuery(options);
    const url2 = queryString ? `/emails/metrics?${queryString}` : "/emails/metrics";
    return await this.resend.get(url2, requestOptions);
  }
};
function buildMetricsQuery(options) {
  const params = {
    start_date: options.startDate,
    end_date: options.endDate,
    timezone: options.timezone,
    granularity: options.granularity,
    metrics: options.metrics?.join(","),
    dimensions: options.dimensions?.join(","),
    domain_id: options.domainId?.join(","),
    email_id: options.emailId?.join(","),
    broadcast_id: options.broadcastId?.join(",")
  };
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== void 0 && value !== "") searchParams.set(key, value);
  return searchParams.toString();
}
__name(buildMetricsQuery, "buildMetricsQuery");
var Events$1 = class {
  static {
    __name(this, "Events$1");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async send(payload, requestOptions = {}) {
    return await this.resend.post("/events/send", parseEventToApiOptions(payload), requestOptions);
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/events", payload, requestOptions);
  }
  async get(identifier, requestOptions = {}) {
    return await this.resend.get(`/events/${encodeURIComponent(identifier)}`, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/events", options);
    return await this.resend.get(url2, requestOptions);
  }
  async update(identifier, payload, requestOptions = {}) {
    return await this.resend.patch(`/events/${encodeURIComponent(identifier)}`, payload, requestOptions);
  }
  async remove(identifier, requestOptions = {}) {
    return await this.resend.delete(`/events/${encodeURIComponent(identifier)}`, void 0, requestOptions);
  }
};
function buildInboxPath(selector) {
  const idOrEmail = selector?.inboxId ?? selector?.emailAddress;
  return idOrEmail ? `/inboxes/${encodeURIComponent(idOrEmail)}` : void 0;
}
__name(buildInboxPath, "buildInboxPath");
var missingInboxError = /* @__PURE__ */ __name(() => ({
  data: null,
  headers: null,
  error: {
    message: "Missing `inboxId` or `emailAddress` field.",
    statusCode: null,
    name: "missing_required_field"
  }
}), "missingInboxError");
var InboxAgent = class {
  static {
    __name(this, "InboxAgent");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async get(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.get(`${inboxPath}/agent`, requestOptions);
  }
  async update(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { instructions, tone, actions } = options;
    return this.resend.patch(`${inboxPath}/agent`, {
      instructions,
      tone,
      actions
    }, requestOptions);
  }
};
var InboxDrafts = class {
  static {
    __name(this, "InboxDrafts");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { limit, after, before } = options;
    const url2 = buildQueryUrl(`${inboxPath}/drafts`, {
      limit,
      after,
      before
    });
    return this.resend.get(url2, requestOptions);
  }
  async create(payload, options = {}) {
    const inboxPath = buildInboxPath(payload);
    if (!inboxPath) return missingInboxError();
    const { inboxId, emailAddress, threadId, replyToEmailId, attachments, ...content } = payload;
    return this.resend.post(`${inboxPath}/drafts`, {
      ...content,
      attachments: parseAttachments(attachments),
      thread_id: threadId,
      reply_to_email_id: replyToEmailId
    }, options);
  }
  async get(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.get(`${inboxPath}/drafts/${options.draftId}`, requestOptions);
  }
  async update(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { inboxId, emailAddress, draftId, attachments, ...content } = options;
    return this.resend.patch(`${inboxPath}/drafts/${draftId}`, {
      ...content,
      attachments: attachments === null ? null : parseAttachments(attachments)
    }, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.delete(`${inboxPath}/drafts/${options.draftId}`, void 0, requestOptions);
  }
  async send(payload, options = {}) {
    const inboxPath = buildInboxPath(payload);
    if (!inboxPath) return missingInboxError();
    const { draftId, headers } = payload;
    return this.resend.post(`${inboxPath}/drafts/${draftId}/send`, headers ? { headers } : void 0, options);
  }
};
var InboxLabels = class {
  static {
    __name(this, "InboxLabels");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.get(`${inboxPath}/labels`, requestOptions);
  }
  async create(payload, options = {}) {
    const inboxPath = buildInboxPath(payload);
    if (!inboxPath) return missingInboxError();
    const { name, color } = payload;
    return this.resend.post(`${inboxPath}/labels`, {
      name,
      color
    }, options);
  }
  async update(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { labelId, name, color } = options;
    return this.resend.patch(`${inboxPath}/labels/${labelId}`, {
      name,
      color
    }, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.delete(`${inboxPath}/labels/${options.labelId}`, void 0, requestOptions);
  }
};
var InboxThreadEmails = class {
  static {
    __name(this, "InboxThreadEmails");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { inboxId, emailAddress, threadId, ...pagination } = options;
    const url2 = buildPaginationUrl(`${inboxPath}/threads/${threadId}/emails`, pagination);
    return this.resend.get(url2, requestOptions);
  }
  async get(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { threadId, emailId } = options;
    return this.resend.get(`${inboxPath}/threads/${threadId}/emails/${emailId}`, requestOptions);
  }
  async reply(payload, options = {}) {
    const inboxPath = buildInboxPath(payload);
    if (!inboxPath) return missingInboxError();
    const { threadId, emailId, cc, bcc, html, text: text2, subject, replyAll, attachments, headers } = payload;
    return this.resend.post(`${inboxPath}/threads/${threadId}/emails/${emailId}/reply`, {
      cc,
      bcc,
      html,
      text: text2,
      subject,
      reply_all: replyAll,
      attachments: parseAttachments(attachments),
      headers
    }, options);
  }
  async forward(payload, options = {}) {
    const inboxPath = buildInboxPath(payload);
    if (!inboxPath) return missingInboxError();
    const { threadId, emailId, to, cc, bcc, html, text: text2, subject, attachments, headers } = payload;
    return this.resend.post(`${inboxPath}/threads/${threadId}/emails/${emailId}/forward`, {
      to,
      cc,
      bcc,
      html,
      text: text2,
      subject,
      attachments: parseAttachments(attachments),
      headers
    }, options);
  }
};
var InboxThreadLabels = class {
  static {
    __name(this, "InboxThreadLabels");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async add(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { threadId, labels } = options;
    return this.resend.post(`${inboxPath}/threads/${threadId}/labels`, { labels }, requestOptions);
  }
  async set(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { threadId, labels } = options;
    return this.resend.put(`${inboxPath}/threads/${threadId}/labels`, { labels }, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { threadId, labelId } = options;
    return this.resend.delete(`${inboxPath}/threads/${threadId}/labels/${labelId}`, void 0, requestOptions);
  }
};
var InboxThreads = class {
  static {
    __name(this, "InboxThreads");
  }
  constructor(resend) {
    this.resend = resend;
    this.emails = new InboxThreadEmails(resend);
    this.labels = new InboxThreadLabels(resend);
  }
  async list(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { folders, labels, read, limit, after, before } = options;
    const url2 = buildQueryUrl(`${inboxPath}/threads`, {
      folders,
      labels,
      read,
      limit,
      after,
      before
    });
    return this.resend.get(url2, requestOptions);
  }
  async search(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { folders, labels, read, query, from, to, cc, bcc, hasAttachment, startDate, endDate, limit, after, before } = options;
    const url2 = buildQueryUrl(`${inboxPath}/threads/search`, {
      folders,
      labels,
      read,
      query,
      from,
      to,
      cc,
      bcc,
      has_attachment: hasAttachment,
      start_date: startDate,
      end_date: endDate,
      limit,
      after,
      before
    });
    return this.resend.get(url2, requestOptions);
  }
  async get(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.get(`${inboxPath}/threads/${options.threadId}`, requestOptions);
  }
  async update(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    const { threadId, read, folder } = options;
    return this.resend.patch(`${inboxPath}/threads/${threadId}`, {
      read,
      folder
    }, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    const inboxPath = buildInboxPath(options);
    if (!inboxPath) return missingInboxError();
    return this.resend.delete(`${inboxPath}/threads/${options.threadId}`, void 0, requestOptions);
  }
};
var Inboxes = class {
  static {
    __name(this, "Inboxes");
  }
  constructor(resend) {
    this.resend = resend;
    this.threads = new InboxThreads(resend);
    this.labels = new InboxLabels(resend);
    this.drafts = new InboxDrafts(resend);
    this.agent = new InboxAgent(resend);
  }
  async create(payload, options = {}) {
    return this.resend.post("/inboxes", {
      email_address: payload.emailAddress,
      name: payload.name,
      forwarding: payload.forwarding,
      from_name: payload.fromName
    }, options);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/inboxes", options);
    return this.resend.get(url2, requestOptions);
  }
  async get(idOrEmail, requestOptions = {}) {
    return this.resend.get(`/inboxes/${encodeURIComponent(idOrEmail)}`, requestOptions);
  }
  async update(idOrEmail, payload, requestOptions = {}) {
    return this.resend.patch(`/inboxes/${encodeURIComponent(idOrEmail)}`, {
      name: payload.name,
      from_name: payload.fromName
    }, requestOptions);
  }
  async remove(idOrEmail, requestOptions = {}) {
    return this.resend.delete(`/inboxes/${encodeURIComponent(idOrEmail)}`, void 0, requestOptions);
  }
};
var Logs = class {
  static {
    __name(this, "Logs");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/logs", options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/logs/${id}`, requestOptions);
  }
};
var OAuthGrants = class {
  static {
    __name(this, "OAuthGrants");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/oauth/grants", options);
    return await this.resend.get(url2, requestOptions);
  }
  async revoke(id, requestOptions = {}) {
    return await this.resend.delete(`/oauth/grants/${id}`, void 0, requestOptions);
  }
};
var Segments = class {
  static {
    __name(this, "Segments");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/segments", payload, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/segments", options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/segments/${id}`, requestOptions);
  }
  async update(id, payload, requestOptions = {}) {
    return await this.resend.patch(`/segments/${id}`, payload, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/segments/${id}`, void 0, requestOptions);
  }
};
var Batch = class {
  static {
    __name(this, "Batch");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async add(options, requestOptions = {}) {
    return this.resend.post("/suppressions/batch/add", options, requestOptions);
  }
  async remove(options, requestOptions = {}) {
    return this.resend.post("/suppressions/batch/remove", options, requestOptions);
  }
};
var missingIdentifierError = /* @__PURE__ */ __name(() => ({
  data: null,
  headers: null,
  error: {
    message: "Missing `id` field.",
    statusCode: null,
    name: "missing_required_field"
  }
}), "missingIdentifierError");
var Suppressions = class {
  static {
    __name(this, "Suppressions");
  }
  constructor(resend) {
    this.resend = resend;
    this.batch = new Batch(resend);
  }
  async add(options, requestOptions = {}) {
    return this.resend.post("/suppressions", options, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const queryString = buildSuppressionsQuery(options);
    const url2 = queryString ? `/suppressions?${queryString}` : "/suppressions";
    return this.resend.get(url2, requestOptions);
  }
  async get(idOrEmail, requestOptions = {}) {
    if (!idOrEmail) return missingIdentifierError();
    return this.resend.get(`/suppressions/${encodeURIComponent(idOrEmail)}`, requestOptions);
  }
  async remove(idOrEmail, requestOptions = {}) {
    if (!idOrEmail) return missingIdentifierError();
    return this.resend.delete(`/suppressions/${encodeURIComponent(idOrEmail)}`, void 0, requestOptions);
  }
};
function buildSuppressionsQuery(options) {
  const { origin, ...pagination } = options;
  const searchParams = new URLSearchParams(buildPaginationQuery(pagination));
  if (origin) searchParams.set("origin", origin);
  return searchParams.toString();
}
__name(buildSuppressionsQuery, "buildSuppressionsQuery");
function getPaginationQueryProperties(options = {}) {
  const query = new URLSearchParams();
  if (options.before) query.set("before", options.before);
  if (options.after) query.set("after", options.after);
  if (options.limit) query.set("limit", options.limit.toString());
  return query.size > 0 ? `?${query.toString()}` : "";
}
__name(getPaginationQueryProperties, "getPaginationQueryProperties");
function parseVariables(variables) {
  return variables?.map((variable) => ({
    key: variable.key,
    type: variable.type,
    fallback_value: variable.fallbackValue
  }));
}
__name(parseVariables, "parseVariables");
function parseTemplateToApiOptions(template) {
  return {
    name: "name" in template ? template.name : void 0,
    subject: template.subject,
    html: template.html,
    text: template.text,
    alias: template.alias,
    from: template.from,
    reply_to: template.replyTo,
    variables: parseVariables(template.variables)
  };
}
__name(parseTemplateToApiOptions, "parseTemplateToApiOptions");
var ChainableTemplateResult = class {
  static {
    __name(this, "ChainableTemplateResult");
  }
  constructor(promise, publishFn) {
    this.promise = promise;
    this.publishFn = publishFn;
  }
  then(onfulfilled, onrejected) {
    return this.promise.then(onfulfilled, onrejected);
  }
  async publish(requestOptions = {}) {
    const { data, error, headers } = await this.promise;
    if (error) return {
      data: null,
      headers,
      error
    };
    return this.publishFn(data.id, requestOptions);
  }
};
var Templates = class {
  static {
    __name(this, "Templates");
  }
  constructor(resend) {
    this.resend = resend;
  }
  create(payload, requestOptions = {}) {
    return new ChainableTemplateResult(this.performCreate(payload, requestOptions), this.publish.bind(this));
  }
  async performCreate(payload, requestOptions) {
    const body2 = { ...payload };
    if (payload.react) body2.html = await render(payload.react);
    return this.resend.post("/templates", parseTemplateToApiOptions(body2), requestOptions);
  }
  async remove(identifier, requestOptions = {}) {
    return await this.resend.delete(`/templates/${identifier}`, void 0, requestOptions);
  }
  async get(identifier, requestOptions = {}) {
    return await this.resend.get(`/templates/${identifier}`, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    return this.resend.get(`/templates${getPaginationQueryProperties(options)}`, requestOptions);
  }
  duplicate(identifier, requestOptions = {}) {
    return new ChainableTemplateResult(this.resend.post(`/templates/${identifier}/duplicate`, void 0, requestOptions), this.publish.bind(this));
  }
  async publish(identifier, requestOptions = {}) {
    return await this.resend.post(`/templates/${identifier}/publish`, void 0, requestOptions);
  }
  async update(identifier, payload, requestOptions = {}) {
    return await this.resend.patch(`/templates/${identifier}`, parseTemplateToApiOptions(payload), requestOptions);
  }
};
var Topics = class {
  static {
    __name(this, "Topics");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async create(payload, requestOptions = {}) {
    const { defaultSubscription, ...body2 } = payload;
    return await this.resend.post("/topics", {
      ...body2,
      default_subscription: defaultSubscription
    }, requestOptions);
  }
  async list(requestOptions = {}) {
    return await this.resend.get("/topics", requestOptions);
  }
  async get(id, requestOptions = {}) {
    if (!id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    return await this.resend.get(`/topics/${id}`, requestOptions);
  }
  async update(payload, requestOptions = {}) {
    if (!payload.id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    return await this.resend.patch(`/topics/${payload.id}`, payload, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    if (!id) return {
      data: null,
      headers: null,
      error: {
        message: "Missing `id` field.",
        statusCode: null,
        name: "missing_required_field"
      }
    };
    return await this.resend.delete(`/topics/${id}`, void 0, requestOptions);
  }
};
var Usage = class {
  static {
    __name(this, "Usage");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async get(requestOptions = {}) {
    return await this.resend.get("/usage", requestOptions);
  }
};
var Attempts = class {
  static {
    __name(this, "Attempts");
  }
  constructor(resend) {
    this.resend = resend;
  }
  async list(options, requestOptions = {}) {
    const { webhookId, eventId } = options;
    const url2 = buildPaginationUrl(`/webhooks/${webhookId}/events/${eventId}/attempts`, options);
    return await this.resend.get(url2, requestOptions);
  }
};
var Events = class {
  static {
    __name(this, "Events");
  }
  constructor(resend) {
    this.resend = resend;
    this.attempts = new Attempts(resend);
  }
  async list(options, requestOptions = {}) {
    const { webhookId } = options;
    const url2 = buildPaginationUrl(`/webhooks/${webhookId}/events`, options);
    return await this.resend.get(url2, requestOptions);
  }
  async get(options, requestOptions = {}) {
    const { webhookId, eventId } = options;
    return await this.resend.get(`/webhooks/${webhookId}/events/${eventId}`, requestOptions);
  }
  async replay(options, requestOptions = {}) {
    const { webhookId, eventId } = options;
    return await this.resend.post(`/webhooks/${webhookId}/events/${eventId}/replay`, void 0, requestOptions);
  }
};
var Webhooks = class {
  static {
    __name(this, "Webhooks");
  }
  constructor(resend) {
    this.resend = resend;
    this.events = new Events(resend);
  }
  async create(payload, requestOptions = {}) {
    return await this.resend.post("/webhooks", payload, requestOptions);
  }
  async get(id, requestOptions = {}) {
    return await this.resend.get(`/webhooks/${id}`, requestOptions);
  }
  async list(options = {}, requestOptions = {}) {
    const url2 = buildPaginationUrl("/webhooks", options);
    return await this.resend.get(url2, requestOptions);
  }
  async update(id, payload, requestOptions = {}) {
    return await this.resend.patch(`/webhooks/${id}`, payload, requestOptions);
  }
  async remove(id, requestOptions = {}) {
    return await this.resend.delete(`/webhooks/${id}`, void 0, requestOptions);
  }
  async rotateSigningSecret(id, requestOptions = {}) {
    return await this.resend.post(`/webhooks/${id}/signing-secret/rotate`, void 0, requestOptions);
  }
  verify(payload) {
    return new import_standardwebhooks.Webhook(payload.webhookSecret).verify(payload.payload, {
      "webhook-id": payload.headers.id,
      "webhook-timestamp": payload.headers.timestamp,
      "webhook-signature": payload.headers.signature
    });
  }
};
var defaultBaseUrl = "https://api.resend.com";
var defaultUserAgent = `resend-node:${version2}`;
function getDefaultBaseUrl() {
  return typeof process !== "undefined" && process.env ? process.env.RESEND_BASE_URL || defaultBaseUrl : defaultBaseUrl;
}
__name(getDefaultBaseUrl, "getDefaultBaseUrl");
function getDefaultUserAgent() {
  return typeof process !== "undefined" && process.env ? process.env.RESEND_USER_AGENT || defaultUserAgent : defaultUserAgent;
}
__name(getDefaultUserAgent, "getDefaultUserAgent");
function isDebugEnabled() {
  return typeof process !== "undefined" && process.env ? process.env.RESEND_DEBUG === "true" : false;
}
__name(isDebugEnabled, "isDebugEnabled");
var Resend = class {
  static {
    __name(this, "Resend");
  }
  constructor(key, options) {
    this.key = key;
    this.segments = new Segments(this);
    this.apiKeys = new ApiKeys(this);
    this.audiences = this.segments;
    this.automations = new Automations(this);
    this.batch = new Batch$1(this);
    this.broadcasts = new Broadcasts(this);
    this.contactProperties = new ContactProperties(this);
    this.contacts = new Contacts(this);
    this.domains = new Domains(this);
    this.emails = new Emails(this);
    this.events = new Events$1(this);
    this.inboxes = new Inboxes(this);
    this.logs = new Logs(this);
    this.oauthGrants = new OAuthGrants(this);
    this.suppressions = new Suppressions(this);
    this.templates = new Templates(this);
    this.topics = new Topics(this);
    this.usage = new Usage(this);
    this.webhooks = new Webhooks(this);
    if (!key) {
      if (typeof process !== "undefined" && process.env) this.key = process.env.RESEND_API_KEY;
      if (!this.key) throw new Error('Missing API key. Pass it to the constructor `new Resend("re_123")`');
    }
    this.baseUrl = options?.baseUrl ?? getDefaultBaseUrl();
    this.userAgent = options?.userAgent ?? getDefaultUserAgent();
    this.debug = isDebugEnabled();
    this.headers = new Headers({
      Authorization: `Bearer ${this.key}`,
      "User-Agent": this.userAgent,
      "Content-Type": "application/json"
    });
  }
  logError(error, path, status) {
    if (!this.debug) return;
    console.error("[Resend API Error]:", {
      ...status !== void 0 && { status },
      error,
      path
    });
  }
  async fetchRequest(path, options = {}) {
    if (hasDotSegment(path)) return {
      data: null,
      error: {
        message: "Path parameters cannot be `.` or `..`.",
        statusCode: null,
        name: "invalid_parameter"
      },
      headers: null
    };
    const { signal } = options;
    try {
      const response = await fetch(`${this.baseUrl}${path}`, options);
      if (!response.ok) try {
        const rawError = await response.text();
        const parsedError = JSON.parse(rawError);
        this.logError(parsedError, path, response.status);
        return {
          data: null,
          error: parsedError,
          headers: Object.fromEntries(response.headers.entries())
        };
      } catch (err) {
        if (signal?.aborted && err === signal.reason) throw err;
        if (err instanceof SyntaxError) {
          const error2 = {
            name: "application_error",
            statusCode: response.status,
            message: "Internal server error. We are unable to process your request right now, please try again later."
          };
          this.logError(error2, path, response.status);
          return {
            data: null,
            error: error2,
            headers: Object.fromEntries(response.headers.entries())
          };
        }
        const error = {
          message: response.statusText,
          statusCode: response.status,
          name: "application_error"
        };
        if (err instanceof Error) {
          const errorWithMessage = {
            ...error,
            message: err.message
          };
          this.logError(errorWithMessage, path, response.status);
          return {
            data: null,
            error: errorWithMessage,
            headers: Object.fromEntries(response.headers.entries())
          };
        }
        this.logError(error, path, response.status);
        return {
          data: null,
          error,
          headers: Object.fromEntries(response.headers.entries())
        };
      }
      return {
        data: await response.json(),
        error: null,
        headers: Object.fromEntries(response.headers.entries())
      };
    } catch {
      const error = {
        name: "application_error",
        statusCode: null,
        message: "Unable to fetch data. The request could not be resolved."
      };
      this.logError(error, path);
      return {
        data: null,
        error,
        headers: null
      };
    }
  }
  async post(path, entity, options = {}) {
    const headers = new Headers(this.headers);
    const isFormData = typeof FormData !== "undefined" && entity instanceof FormData;
    if (isFormData) headers.delete("Content-Type");
    if (options.headers) for (const [key, value] of new Headers(options.headers).entries()) headers.set(key, value);
    if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);
    const requestOptions = {
      method: "POST",
      body: isFormData ? entity : JSON.stringify(entity),
      ...options,
      headers
    };
    return this.fetchRequest(path, requestOptions);
  }
  async get(path, options = {}) {
    const headers = new Headers(this.headers);
    if (options.headers) for (const [key, value] of new Headers(options.headers).entries()) headers.set(key, value);
    const requestOptions = {
      method: "GET",
      ...options,
      headers
    };
    return this.fetchRequest(path, requestOptions);
  }
  async put(path, entity, options = {}) {
    const headers = new Headers(this.headers);
    if (options.headers) for (const [key, value] of new Headers(options.headers).entries()) headers.set(key, value);
    const requestOptions = {
      method: "PUT",
      body: JSON.stringify(entity),
      ...options,
      headers
    };
    return this.fetchRequest(path, requestOptions);
  }
  async patch(path, entity, options = {}) {
    const headers = new Headers(this.headers);
    if (options.headers) for (const [key, value] of new Headers(options.headers).entries()) headers.set(key, value);
    const requestOptions = {
      method: "PATCH",
      body: JSON.stringify(entity),
      ...options,
      headers
    };
    return this.fetchRequest(path, requestOptions);
  }
  async delete(path, query, options = {}) {
    const headers = new Headers(this.headers);
    if (options.headers) for (const [key, value] of new Headers(options.headers).entries()) headers.set(key, value);
    const requestOptions = {
      method: "DELETE",
      body: query === void 0 ? void 0 : JSON.stringify(query),
      ...options,
      headers
    };
    return this.fetchRequest(path, requestOptions);
  }
};

// src/email-service.js
function verificationMailFrom(env2) {
  return env2.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";
}
__name(verificationMailFrom, "verificationMailFrom");
async function sendVerificationMail(env2, mail) {
  const key = env2.RESEND_API_KEY?.trim();
  if (!key?.startsWith("re_")) throw new Error("\u90AE\u4EF6\u670D\u52A1\u5BC6\u94A5\u672A\u914D\u7F6E\u6216\u683C\u5F0F\u4E0D\u6B63\u786E");
  return new Resend(key).emails.send({ ...mail, from: verificationMailFrom(env2) });
}
__name(sendVerificationMail, "sendVerificationMail");

// src/learning-sync.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var courseQuizSubjects = ["cql-xingce-2026-spring", "cql-hanzi", "cql-career", "cql-sociology"];
var legacySubject = /* @__PURE__ */ __name((s) => typeof s === "string" && ["innovation", "maogai", "hgdmy-maogai", "english-culture", "cultural-relics", "microfilm", "hgdmy-sizheng", "hgdmy-mayuan", "hgdmy-jingang", "hgdmy-xigai", "hgdmy-xingce", "hgdmy-gongtongti", ...courseQuizSubjects].includes(s), "legacySubject");
async function resolveSubject(db, uid, subject) {
  if (legacySubject(subject) || await registeredCommunitySubject(subject)) return { valid: true, privateBankAuthorized: false };
  const bankId = privateBankIdFromSubject(subject);
  if (!bankId) return { valid: false, privateBankAuthorized: false };
  const row = await db.prepare("SELECT 1 AS ok FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))").bind(bankId, uid, uid).first();
  return row ? { valid: true, privateBankAuthorized: true } : { valid: false, privateBankAuthorized: false };
}
__name(resolveSubject, "resolveSubject");
var prefixes = { ...Object.fromEntries(courseQuizSubjects.map((id) => [id, new RegExp("^CQL-" + id.slice(4).toUpperCase() + "-\\d+$")])), innovation: /^(OLD-|L\d+-)/, maogai: /^MG-/, "hgdmy-maogai": /^HGD-MG-/, "english-culture": /^ENG-CUL-/, "cultural-relics": /^RELICS-/, microfilm: /^MICROFILM-[1-9]\d*$/, "hgdmy-sizheng": /^HGD-SIZHENG-Q\d+$/, "hgdmy-mayuan": /^HGD-MAYUAN-Q\d+$/, "hgdmy-jingang": /^HGD-JINGANG-Q\d+$/, "hgdmy-xigai": /^HGD-XIGAI-Q\d+$/, "hgdmy-xingce": /^HGD-XINGCE-Q\d+$/, "hgdmy-gongtongti": /^HGD-GONGTONGTI-Q\d+$/ };
var day = /* @__PURE__ */ __name((s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, "day");
function clean2(e, subject, privateBankAuthorized = false) {
  if (!e || typeof e.id !== "string" || !/^[a-f0-9-]{36}$/i.test(e.id) || !Number.isSafeInteger(e.at) || e.at < 15778368e5 || e.at > Date.now() + 864e5 || !day(e.day)) throw Error("\u65E0\u6548\u5B66\u4E60\u4E8B\u4EF6");
  const base = { id: e.id, kind: e.kind, at: e.at, day: e.day };
  if (e.kind === "plan") {
    const p = e.plan;
    if (!p || !day(p.exam) || !Number.isInteger(p.reserve) || p.reserve < 0 || p.reserve > 30 || typeof p.scope !== "string" || p.scope.length > 200) throw Error("\u65E0\u6548\u8003\u8BD5\u8BA1\u5212");
    if (p.target !== void 0 && ![0.85, 0.9, 0.95].includes(p.target)) throw Error("\u65E0\u6548\u76EE\u6807\u8BB0\u5FC6\u7387");
    if (p.startDay !== void 0 && (!day(p.startDay) || p.startDay > e.day)) throw Error("\u65E0\u6548\u8BA1\u5212\u8D77\u59CB\u65E5\u671F");
    return { ...base, plan: { exam: p.exam, reserve: p.reserve, scope: p.scope, target: p.target ?? 0.9, ...p.startDay ? { startDay: p.startDay } : {} } };
  }
  const validQuestionId = typeof e.questionId === "string" && e.questionId.length <= 100 && (prefixes[subject]?.test(e.questionId) || communityQuestionBelongs(subject, e.questionId) || supplementBelongs(subject, e.questionId) || privateBankAuthorized && privateBankQuestionBelongs(subject, e.questionId));
  if (!validQuestionId) throw Error("\u65E0\u6548\u9898\u76EE ID");
  if (e.kind === "intro") return { ...base, questionId: e.questionId, ...e.difficult === true ? { difficult: true } : {}, ...typeof e.relearnOf === "string" && /^[a-f0-9-]{36}$/i.test(e.relearnOf) ? { relearnOf: e.relearnOf } : {} };
  if (e.kind === "rate" && [1, 2, 3, 4].includes(e.rating)) return { ...base, questionId: e.questionId, rating: e.rating, ...e.source === "practice" ? { source: "practice" } : {}, ...e.rating === 1 && e.relearned === true ? { relearned: true } : {} };
  throw Error("\u65E0\u6548\u4E8B\u4EF6\u7C7B\u578B");
}
__name(clean2, "clean");
function insertStatements(db, uid, subject, items) {
  const statements = [];
  for (let i = 0; i < items.length; i += 20) {
    const group = items.slice(i, i + 20);
    statements.push(db.prepare("INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES " + group.map(() => "(?,?,?,?)").join(",") + " ON CONFLICT(user_id,subject,event_id) DO NOTHING").bind(...group.flatMap((e) => [uid, subject, e.id, JSON.stringify(e)])));
  }
  return statements;
}
__name(insertStatements, "insertStatements");
var selectPage = /* @__PURE__ */ __name((db, uid, subject, after) => db.prepare("SELECT seq,payload FROM LearningEvents WHERE user_id=? AND subject=? AND seq>? ORDER BY seq LIMIT 201").bind(uid, subject, after), "selectPage");
function pageResult(res, after) {
  const rows = res.results || [], page = rows.slice(0, 200);
  return { events: page.map((r) => JSON.parse(r.payload)), cursor: page.at(-1)?.seq || after, more: rows.length > 200 };
}
__name(pageResult, "pageResult");
function registerLearningRoutes(app2) {
  app2.post("/api/learning/exchange", async (c) => {
    const uid = c.get("user")?.id;
    c.header("Cache-Control", "no-store");
    if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    let subject, after, body2;
    try {
      const raw2 = await c.req.text();
      if (raw2.length > 8e4) return c.json({ error: "\u8BF7\u6C42\u8FC7\u5927" }, 413);
      body2 = JSON.parse(raw2);
      subject = body2.subject;
      after = body2.after ?? 0;
      if (!Number.isSafeInteger(after) || after < 0 || !Array.isArray(body2.events) || body2.events.length > 50) throw Error("\u65E0\u6548\u540C\u6B65\u8BF7\u6C42");
    } catch {
      return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u6216\u6E38\u6807\u65E0\u6548" }, 400);
    }
    try {
      const subjectInfo = await resolveSubject(c.env.DB, uid, subject);
      if (!subjectInfo.valid) return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u6216\u6E38\u6807\u65E0\u6548" }, 400);
      let items;
      try {
        items = body2.events.map((e) => clean2(e, subject, subjectInfo.privateBankAuthorized));
      } catch {
        return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u6216\u6E38\u6807\u65E0\u6548" }, 400);
      }
      const db = c.env.DB;
      const select = selectPage(db, uid, subject, after);
      const res = items.length ? (await db.batch([...insertStatements(db, uid, subject, items), select])).at(-1) : await select.all();
      return c.json({ success: true, userId: uid, ack: items.map((e) => e.id), ...pageResult(res, after) });
    } catch (e) {
      console.error("[learning exchange]", e);
      return c.json({ error: "\u5B66\u4E60\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528" }, 500);
    }
  });
  app2.post("/api/learning/events", async (c) => {
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    let subject, events;
    try {
      const raw2 = await c.req.text();
      if (raw2.length > 8e4) return c.json({ error: "\u8BF7\u6C42\u8FC7\u5927" }, 413);
      ({ subject, events } = JSON.parse(raw2));
      if (!Array.isArray(events) || events.length > 50) throw Error("\u65E0\u6548\u4E8B\u4EF6\u6570");
    } catch (e) {
      console.error("[learning upload]", e);
      return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    try {
      const subjectInfo = await resolveSubject(c.env.DB, uid, subject);
      if (!subjectInfo.valid) return c.json({ error: "\u65E0\u6548\u79D1\u76EE" }, 400);
      let items;
      try {
        items = events.map((e) => clean2(e, subject, subjectInfo.privateBankAuthorized));
      } catch (e) {
        console.error("[learning upload]", e);
        return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u65E0\u6548" }, 400);
      }
      if (items.length) await c.env.DB.batch(insertStatements(c.env.DB, uid, subject, items));
      c.header("Cache-Control", "no-store");
      return c.json({ success: true, userId: uid });
    } catch (e) {
      console.error("[learning upload]", e);
      return c.json({ error: "\u5B66\u4E60\u4E8B\u4EF6\u4E0A\u4F20\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
  app2.get("/api/learning/events", async (c) => {
    const uid = c.get("user")?.id, subject = c.req.query("subject"), after = Number(c.req.query("after") || 0);
    if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    if (!Number.isSafeInteger(after) || after < 0) return c.json({ error: "\u65E0\u6548\u79D1\u76EE\u6216\u6E38\u6807" }, 400);
    try {
      const subjectInfo = await resolveSubject(c.env.DB, uid, subject);
      if (!subjectInfo.valid) return c.json({ error: "\u65E0\u6548\u79D1\u76EE\u6216\u6E38\u6807" }, 400);
      const res = await c.env.DB.prepare("SELECT seq,payload FROM LearningEvents WHERE user_id=? AND subject=? AND seq>? ORDER BY seq LIMIT 201").bind(uid, subject, after).all();
      const rows = res.results || [], page = rows.slice(0, 200);
      c.header("Cache-Control", "no-store");
      return c.json({ success: true, userId: uid, events: page.map((r) => JSON.parse(r.payload)), cursor: page.at(-1)?.seq || after, more: rows.length > 200 });
    } catch (e) {
      console.error("[learning pull]", e);
      return c.json({ error: "\u5B66\u4E60\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528" }, 500);
    }
  });
}
__name(registerLearningRoutes, "registerLearningRoutes");

// src/study-time.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();

// ../hfut-quiz_cf/src/utils/studyTimeIntervals.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var DAY_SECONDS = 86400;
var MODES = ["quiz", "memorize", "smart-learning", "mistakes", "favorites"];
var utcDay = /* @__PURE__ */ __name((s) => Math.floor(s / DAY_SECONDS), "utcDay");
var isSubject = /* @__PURE__ */ __name((s) => typeof s === "string" && s.length > 0 && s.length <= 160 && /^[a-zA-Z0-9_-]+$/.test(s), "isSubject");
function validSpan(x, day2) {
  return Array.isArray(x) && x.length === 4 && Number.isSafeInteger(x[0]) && Number.isSafeInteger(x[1]) && x[0] >= 0 && x[1] > x[0] && x[1] - x[0] <= DAY_SECONDS && isSubject(x[2]) && MODES.includes(x[3]) && (day2 === void 0 || utcDay(x[0]) === day2 && utcDay(x[1] - 1) === day2);
}
__name(validSpan, "validSpan");
function mergeSpans(...lists) {
  const events = [];
  for (const list of lists) for (const x of list || []) if (validSpan(x)) {
    const key = x[2] + ":" + x[3];
    events.push([x[0], key, 1], [x[1], key, -1]);
  }
  events.sort((a, b) => a[0] - b[0]);
  const active = /* @__PURE__ */ new Map(), out = [];
  let previous = null;
  for (let i = 0; i < events.length; ) {
    const at = events[i][0];
    if (previous !== null && at > previous && active.size) {
      const key = [...active.keys()].sort()[0], [subject, mode] = key.split(":");
      const last = out.at(-1);
      if (last && last[1] === previous && last[2] === subject && last[3] === mode) last[1] = at;
      else out.push([previous, at, subject, mode]);
    }
    while (i < events.length && events[i][0] === at) {
      const [, key, delta] = events[i++], n = (active.get(key) || 0) + delta;
      if (n) active.set(key, n);
      else active.delete(key);
    }
    previous = at;
  }
  return out;
}
__name(mergeSpans, "mergeSpans");

// src/study-time.js
var PAGE = 30;
var MAX_SPANS = 4096;
function validateStudyDays(body2, now = Date.now()) {
  if (!body2 || !Array.isArray(body2.days) || body2.days.length > 10 || !(body2.before === null || body2.before === void 0 || Number.isSafeInteger(body2.before))) throw Error("\u65E0\u6548\u5B66\u4E60\u65F6\u957F\u8BF7\u6C42");
  const seen = /* @__PURE__ */ new Set(), end = Math.floor(now / 1e3) + 60;
  return body2.days.map((row) => {
    if (!row || !Number.isSafeInteger(row.day) || row.day < 0 || row.day > utcDay(end) || seen.has(row.day) || !Array.isArray(row.spans) || row.spans.length > MAX_SPANS || row.spans.some((x) => !validSpan(x, row.day) || x[1] > end || x[2].startsWith("custom_"))) throw Error("\u65E0\u6548\u5B66\u4E60\u65F6\u957F\u533A\u95F4");
    seen.add(row.day);
    return { day: row.day, spans: mergeSpans(row.spans) };
  });
}
__name(validateStudyDays, "validateStudyDays");
async function mergeStudyDay(db, uid, day2, spans) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await db.prepare("SELECT payload,version FROM StudyTimeDays WHERE user_id=? AND day=?").bind(uid, day2).first();
    const old = row ? JSON.parse(row.payload) : [], merged = mergeSpans(old, spans), payload = JSON.stringify(merged);
    if (merged.length > MAX_SPANS || payload.length > 2e5) throw Error("\u6BCF\u65E5\u5B66\u4E60\u533A\u95F4\u8D85\u51FA\u989D\u5EA6");
    if (row && payload === row.payload) return { day: day2, spans: merged };
    const res = row ? await db.prepare("UPDATE StudyTimeDays SET payload=?,version=version+1 WHERE user_id=? AND day=? AND version=?").bind(payload, uid, day2, row.version).run() : await db.prepare("INSERT INTO StudyTimeDays(user_id,day,payload) VALUES(?,?,?) ON CONFLICT(user_id,day) DO NOTHING").bind(uid, day2, payload).run();
    if (res.meta?.changes === 1) return { day: day2, spans: merged };
  }
  throw Error("\u5B66\u4E60\u65F6\u957F\u5E76\u53D1\u66F4\u65B0\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
}
__name(mergeStudyDay, "mergeStudyDay");
function registerStudyTimeRoutes(app2) {
  app2.post("/api/study-time/exchange", async (c) => {
    c.header("Cache-Control", "no-store");
    const uid = c.get("user")?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    if (!c.get("privacy")?.cloudSync) return c.json({ error: "\u4E91\u540C\u6B65\u5DF2\u5173\u95ED" }, 403);
    let body2, days;
    try {
      if (Number(c.req.header("content-length") || 0) > 3e5) return c.json({ error: "\u540C\u6B65\u6570\u636E\u8FC7\u5927" }, 413);
      const raw2 = await c.req.text();
      if (raw2.length > 3e5) return c.json({ error: "\u540C\u6B65\u6570\u636E\u8FC7\u5927" }, 413);
      body2 = JSON.parse(raw2);
      days = validateStudyDays(body2);
    } catch (e) {
      return c.json({ error: "\u5B66\u4E60\u65F6\u957F\u8BF7\u6C42\u65E0\u6548" }, 400);
    }
    try {
      const db = c.env.DB, updated = [];
      for (const { day: day2, spans } of days) updated.push(await mergeStudyDay(db, uid, day2, spans));
      const before = body2.before ?? utcDay(Math.floor(Date.now() / 1e3)) + 2;
      const res = await db.prepare("SELECT day,payload FROM StudyTimeDays WHERE user_id=? AND day<? ORDER BY day DESC LIMIT ?").bind(uid, before, PAGE + 1).all();
      const data = res.results || [], rows = data.slice(0, PAGE).map((row) => ({ day: row.day, spans: JSON.parse(row.payload) }));
      return c.json({ success: true, userId: uid, updated, rows, nextBefore: data.length > PAGE ? rows.at(-1).day : null });
    } catch (e) {
      const msg = String(e?.message || "");
      if (msg.includes("\u989D\u5EA6")) return c.json({ error: msg }, 413);
      if (msg.includes("\u5E76\u53D1")) return c.json({ error: msg }, 409);
      console.warn("[Study time] sync failed", e.message);
      return c.json({ error: "\u5B66\u4E60\u65F6\u957F\u4E91\u540C\u6B65\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
}
__name(registerStudyTimeRoutes, "registerStudyTimeRoutes");

// src/resource-guard.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var STATE_KEY = "qbank-resource-guard:v1";
var CACHE_MS = 3e4;
var DAYTIME_STALE_MS = 40 * 6e4;
var NIGHTTIME_STALE_MS = 2 * 60 * 6e4;
var DAYTIME_HANDOVER_STALE_MS = 75 * 6e4;
var DAY_MS = 24 * 60 * 6e4;
var EDGE_CACHE_URL = "https://qbank-resource-guard.internal/state";
var RESOURCE_LIMITS = Object.freeze({
  workersRequests: 1e5,
  d1RowsRead: 5e6,
  d1RowsWritten: 1e5
});
var LEVELS = [
  { level: 0, mode: "normal", label: "\u6B63\u5E38\u8FD0\u884C" },
  { level: 1, mode: "warning", label: "\u8D44\u6E90\u9884\u8B66" },
  { level: 2, mode: "sync-paused", label: "\u4E91\u540C\u6B65\u6682\u505C" },
  { level: 3, mode: "restricted", label: "\u975E\u6838\u5FC3\u670D\u52A1\u6682\u505C" },
  { level: 4, mode: "critical", label: "\u6838\u5FC3\u4FDD\u62A4\u6A21\u5F0F" }
];
var cachedState = null;
var cachedUntil = 0;
var pendingRead = null;
var utcDay2 = /* @__PURE__ */ __name((now) => new Date(now).toISOString().slice(0, 10), "utcDay");
var nextUtcMidnight = /* @__PURE__ */ __name((now) => new Date(Date.UTC(
  new Date(now).getUTCFullYear(),
  new Date(now).getUTCMonth(),
  new Date(now).getUTCDate() + 1
)).toISOString(), "nextUtcMidnight");
function beijingHour(timestamp) {
  return (new Date(timestamp).getUTCHours() + 8) % 24;
}
__name(beijingHour, "beijingHour");
function resourceMonitorStaleAfterMs(lastCheckedAt, now = Date.now()) {
  const checkedAt = typeof lastCheckedAt === "number" ? lastCheckedAt : Date.parse(lastCheckedAt);
  if (!Number.isFinite(checkedAt)) return NIGHTTIME_STALE_MS;
  const currentIsDaytime = beijingHour(now) >= 8;
  const lastCheckWasDaytime = beijingHour(checkedAt) >= 8;
  if (!currentIsDaytime) return NIGHTTIME_STALE_MS;
  return lastCheckWasDaytime ? DAYTIME_STALE_MS : DAYTIME_HANDOVER_STALE_MS;
}
__name(resourceMonitorStaleAfterMs, "resourceMonitorStaleAfterMs");
function defaultState(now = Date.now()) {
  return {
    day: utcDay2(now),
    level: 0,
    mode: "normal",
    label: "\u6B63\u5E38\u8FD0\u884C",
    monitorReady: false,
    metrics: null,
    lastCheckedAt: null,
    resetAt: nextUtcMidnight(now),
    stale: false
  };
}
__name(defaultState, "defaultState");
function levelForRatio(ratio) {
  if (ratio >= 0.95) return 4;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.85) return 2;
  if (ratio >= 0.8) return 1;
  return 0;
}
__name(levelForRatio, "levelForRatio");
function modeForLevel(level) {
  return LEVELS[Math.max(0, Math.min(4, Number(level) || 0))];
}
__name(modeForLevel, "modeForLevel");
async function readEdgeCache(now) {
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return null;
    const response = await cache.match(new Request(EDGE_CACHE_URL));
    if (!response) return null;
    return normalizeStoredState(await response.json(), now);
  } catch {
    return null;
  }
}
__name(readEdgeCache, "readEdgeCache");
async function writeEdgeCache(state) {
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return;
    await cache.put(new Request(EDGE_CACHE_URL), new Response(JSON.stringify(state), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=30" }
    }));
  } catch {
  }
}
__name(writeEdgeCache, "writeEdgeCache");
async function clearEdgeCache() {
  try {
    const cache = globalThis.caches?.default;
    if (cache) await cache.delete(new Request(EDGE_CACHE_URL));
  } catch {
  }
}
__name(clearEdgeCache, "clearEdgeCache");
function normalizeStoredState(value, now = Date.now()) {
  const fallback = defaultState(now);
  if (!value || typeof value !== "object" || value.day !== fallback.day) return fallback;
  const level = Math.max(0, Math.min(4, Number(value.level) || 0));
  const mode = modeForLevel(level);
  return {
    ...fallback,
    ...value,
    level,
    mode: mode.mode,
    label: mode.label,
    monitorReady: value.monitorReady === true,
    stale: false,
    resetAt: fallback.resetAt
  };
}
__name(normalizeStoredState, "normalizeStoredState");
function clearResourceGuardCache() {
  cachedState = null;
  cachedUntil = 0;
  pendingRead = null;
}
__name(clearResourceGuardCache, "clearResourceGuardCache");
async function readResourceGuardState(env2, now = Date.now()) {
  if (cachedState && cachedState.day === utcDay2(now) && now < cachedUntil) {
    if (cachedState.monitorReady && cachedState.lastCheckedAt && now - Date.parse(cachedState.lastCheckedAt) > resourceMonitorStaleAfterMs(cachedState.lastCheckedAt, now)) {
      const level = Math.max(2, cachedState.level);
      const mode = modeForLevel(level);
      return { ...cachedState, level, mode: mode.mode, label: mode.label, stale: true, reason: "monitor_stale" };
    }
    return cachedState;
  }
  if (!env2?.RESOURCE_GUARD) {
    const state = defaultState(now);
    cachedState = state;
    cachedUntil = now + CACHE_MS;
    return state;
  }
  const edgeState = await readEdgeCache(now);
  if (edgeState) {
    cachedState = edgeState;
    cachedUntil = now + CACHE_MS;
    if (edgeState.monitorReady && edgeState.lastCheckedAt && now - Date.parse(edgeState.lastCheckedAt) > resourceMonitorStaleAfterMs(edgeState.lastCheckedAt, now)) {
      const level = Math.max(2, edgeState.level), mode = modeForLevel(level);
      return { ...edgeState, level, mode: mode.mode, label: mode.label, stale: true, reason: "monitor_stale" };
    }
    return edgeState;
  }
  if (pendingRead) return pendingRead;
  pendingRead = (async () => {
    try {
      const stored = await env2.RESOURCE_GUARD.get(STATE_KEY, "json");
      const state = normalizeStoredState(stored, now);
      if (state.monitorReady && state.lastCheckedAt && now - Date.parse(state.lastCheckedAt) > resourceMonitorStaleAfterMs(state.lastCheckedAt, now)) {
        const level = Math.max(2, state.level);
        const mode = modeForLevel(level);
        Object.assign(state, { level, mode: mode.mode, label: mode.label, stale: true, reason: "monitor_stale" });
      }
      cachedState = state;
      cachedUntil = now + CACHE_MS;
      await writeEdgeCache(state);
      return state;
    } catch {
      const fallback = cachedState || {
        ...defaultState(now),
        level: 2,
        mode: "sync-paused",
        label: "\u4E91\u540C\u6B65\u6682\u505C",
        reason: "guard_state_unavailable"
      };
      cachedState = fallback;
      cachedUntil = now + 5e3;
      return fallback;
    } finally {
      pendingRead = null;
    }
  })();
  return pendingRead;
}
__name(readResourceGuardState, "readResourceGuardState");
function resourceGuardDecision(path, method, state) {
  const level = Number(state?.level) || 0;
  const essentialAccountPaths = /* @__PURE__ */ new Set(["/api/register", "/api/verify-email"]);
  if (method === "OPTIONS" || path === "/api/login" || path === "/api/resource-status" || essentialAccountPaths.has(path)) return null;
  const warningPaths = /* @__PURE__ */ new Set([
    "/api/site-metrics",
    "/api/site-metrics/visit",
    "/api/onlineCount",
    "/api/getWrongQuestionRanking",
    "/api/SystemConfig",
    "/api/announcements",
    "/api/heartbeat",
    "/api/batchRecord"
  ]);
  const privateBankPath = path.startsWith("/api/private-banks");
  if (privateBankPath && state?.monitorReady !== true) return { blocked: true, level: Math.max(1, level), reason: "resource_monitor_unavailable" };
  if (level >= 1 && (warningPaths.has(path) || privateBankPath)) return { blocked: true, level, reason: "optional_service" };
  const syncPaths = /* @__PURE__ */ new Set([
    "/api/sync-all",
    "/api/secureSync",
    "/api/userProgress",
    "/api/user/report-bundle",
    "/api/learning/exchange",
    "/api/learning/events",
    "/api/study-time/exchange",
    "/api/site-sync",
    "/api/site-sync/exchange",
    "/api/site-sync/course"
  ]);
  if (level >= 2 && (syncPaths.has(path) || path.startsWith("/api/site-sync/"))) {
    return { blocked: true, level, reason: "cloud_sync" };
  }
  const restrictedPaths = [
    "/api/bank-contributions",
    "/api/question-corrections",
    "/api/correction-jobs",
    "/api/bank-contribution-jobs",
    "/api/feedback",
    "/api/feedback-jobs"
  ];
  const restricted = restrictedPaths.some((prefix) => path === prefix || path.startsWith(prefix + "/"));
  if (level >= 3 && restricted) return { blocked: true, level, reason: "non_core_service" };
  if (level >= 4) {
    const securityPaths = /* @__PURE__ */ new Set([
      "/api/password-reset/request",
      "/api/password-reset/confirm",
      "/api/account/privacy",
      "/api/account/privacy/withdraw",
      "/api/account/delete"
    ]);
    if (!securityPaths.has(path)) return { blocked: true, level, reason: "critical_protection" };
  }
  return null;
}
__name(resourceGuardDecision, "resourceGuardDecision");
function resourceProtectionResponse(state) {
  const resetAt = state?.resetAt || nextUtcMidnight(Date.now());
  const seconds = Math.max(1, Math.ceil((Date.parse(resetAt) - Date.now()) / 1e3));
  return {
    status: 503,
    retryAfter: seconds,
    body: {
      error: "\u670D\u52A1\u5668\u6B63\u5728\u8FDB\u884C\u8D44\u6E90\u4FDD\u62A4\uFF0C\u4E91\u7AEF\u529F\u80FD\u6682\u65F6\u6682\u505C\uFF1B\u672C\u5730\u9898\u5E93\u548C\u5B66\u4E60\u8BB0\u5F55\u4E0D\u53D7\u5F71\u54CD\u3002",
      code: "RESOURCE_PROTECTION_ACTIVE",
      resourceStatus: state
    }
  };
}
__name(resourceProtectionResponse, "resourceProtectionResponse");
function calculateResourceLevel({ workersRequests, d1RowsRead, d1RowsWritten }, now = Date.now()) {
  const actualRatios = {
    workersRequests: Math.max(0, Number(workersRequests) || 0) / RESOURCE_LIMITS.workersRequests,
    d1RowsRead: Math.max(0, Number(d1RowsRead) || 0) / RESOURCE_LIMITS.d1RowsRead,
    d1RowsWritten: Math.max(0, Number(d1RowsWritten) || 0) / RESOURCE_LIMITS.d1RowsWritten
  };
  const actualRatio = Math.max(...Object.values(actualRatios));
  const start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const elapsedRatio = Math.max(0, Math.min(1, (now - start) / DAY_MS));
  const projectedRatio = elapsedRatio >= 1 / 48 ? actualRatio / elapsedRatio : actualRatio;
  const riskRatio = Math.max(actualRatio, projectedRatio);
  return {
    level: levelForRatio(riskRatio),
    actualRatio,
    projectedRatio,
    riskRatio,
    elapsedRatio,
    actualRatios
  };
}
__name(calculateResourceLevel, "calculateResourceLevel");
async function refreshResourceGuard(env2, { now = Date.now(), fetcher = fetch } = {}) {
  if (!env2?.RESOURCE_GUARD) return { ...defaultState(now), reason: "kv_binding_missing" };
  const token = env2.QBANK_CF_ANALYTICS_TOKEN;
  const accountTag = env2.QBANK_CF_ACCOUNT_ID;
  if (typeof token !== "string" || !token.trim() || typeof accountTag !== "string" || !accountTag.trim()) {
    const previous2 = await env2.RESOURCE_GUARD.get(STATE_KEY, "json").catch(() => null);
    const state2 = { ...normalizeStoredState(previous2, now), monitorReady: false, reason: "analytics_token_missing" };
    if (previous2?.day === utcDay2(now) && previous2?.monitorReady === true) {
      state2.level = Math.max(2, state2.level);
      const mode2 = modeForLevel(state2.level);
      state2.mode = mode2.mode;
      state2.label = mode2.label;
      await env2.RESOURCE_GUARD.put(STATE_KEY, JSON.stringify(state2), { expirationTtl: 172800 }).catch(() => {
      });
    }
    clearResourceGuardCache();
    await clearEdgeCache();
    cachedState = state2;
    cachedUntil = now + CACHE_MS;
    return state2;
  }
  const day2 = utcDay2(now);
  const start = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate())).toISOString();
  const end = new Date(now).toISOString();
  const query = `query QbankResourceGuard($accountTag:String!, $startTime:DateTime!, $endTime:DateTime!, $day:Date!) {
    viewer { accounts(filter:{accountTag:$accountTag}) {
      workersInvocationsAdaptive(limit:10000,filter:{datetime_geq:$startTime,datetime_lt:$endTime}) { sum { requests } }
      d1AnalyticsAdaptiveGroups(limit:10000,filter:{date_geq:$day,date_leq:$day}) { sum { rowsRead rowsWritten } }
    }}
  }`;
  const response = await fetcher("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({ query, variables: { accountTag, startTime: start, endTime: end, day: day2 } })
  });
  if (!response?.ok) throw new Error("Cloudflare Analytics API request failed");
  const payload = await response.json();
  if (Array.isArray(payload?.errors) && payload.errors.length) throw new Error("Cloudflare Analytics API returned GraphQL errors");
  const account = payload?.data?.viewer?.accounts?.[0];
  if (!account) throw new Error("Cloudflare Analytics account metrics unavailable");
  const workerRows = account.workersInvocationsAdaptive;
  const d1Rows = account.d1AnalyticsAdaptiveGroups;
  if (!Array.isArray(workerRows) || !Array.isArray(d1Rows) || workerRows.length >= 1e4 || d1Rows.length >= 1e4) {
    throw new Error("Cloudflare Analytics metrics were incomplete");
  }
  const metrics = {
    workersRequests: workerRows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.requests) || 0), 0),
    d1RowsRead: d1Rows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.rowsRead) || 0), 0),
    d1RowsWritten: d1Rows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.rowsWritten) || 0), 0)
  };
  const calculated = calculateResourceLevel(metrics, now);
  const previousRaw = await env2.RESOURCE_GUARD.get(STATE_KEY, "json").catch(() => null);
  const previous = normalizeStoredState(previousRaw, now);
  const level = previous.day === day2 ? Math.max(previous.level, calculated.level) : calculated.level;
  const mode = modeForLevel(level);
  const state = {
    day: day2,
    level,
    mode: mode.mode,
    label: mode.label,
    monitorReady: true,
    metrics: {
      ...metrics,
      limits: RESOURCE_LIMITS,
      actualRatio: calculated.actualRatio,
      projectedRatio: calculated.projectedRatio,
      riskRatio: calculated.riskRatio,
      percentages: {
        workersRequests: Math.round(metrics.workersRequests / RESOURCE_LIMITS.workersRequests * 1e3) / 10,
        d1RowsRead: Math.round(metrics.d1RowsRead / RESOURCE_LIMITS.d1RowsRead * 1e3) / 10,
        d1RowsWritten: Math.round(metrics.d1RowsWritten / RESOURCE_LIMITS.d1RowsWritten * 1e3) / 10
      }
    },
    lastCheckedAt: new Date(now).toISOString(),
    resetAt: nextUtcMidnight(now),
    stale: false
  };
  await env2.RESOURCE_GUARD.put(STATE_KEY, JSON.stringify(state), { expirationTtl: 172800 });
  await clearEdgeCache();
  clearResourceGuardCache();
  cachedState = state;
  cachedUntil = now + CACHE_MS;
  return state;
}
__name(refreshResourceGuard, "refreshResourceGuard");

// src/site-sync.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var validCourse = /* @__PURE__ */ __name((s) => typeof s === "string" && /^[a-z][a-z0-9-]{1,17}$/.test(s), "validCourse");
var validQuestion = /* @__PURE__ */ __name((s) => typeof s === "string" && /^[A-Za-z0-9:_-]{1,130}$/.test(s), "validQuestion");
var validRoute = /* @__PURE__ */ __name((s) => typeof s === "string" && s.length <= 200 && /^#\/[a-z][a-z0-9/-]*$/.test(s) && validCourse(s.split("/")[1]) && !s.split("/").some((x) => x === "practice" || x === "attachments"), "validRoute");
var own = /* @__PURE__ */ __name((v) => v !== null && typeof v === "object" && !Array.isArray(v), "own");
var validTime = /* @__PURE__ */ __name((t) => Number.isSafeInteger(t) && t >= 0 && t <= 9e15, "validTime");
var validDevice = /* @__PURE__ */ __name((d) => typeof d === "string" && d.length <= 90, "validDevice");
function compare2(a, b, ta = "t") {
  if (!a) return -1;
  if (!b) return 1;
  if (a[ta] !== b[ta]) return Math.sign(a[ta] - b[ta]);
  if (a.d !== b.d) return a.d < b.d ? -1 : 1;
  if (ta === "t" && "v" in a && "v" in b) return String(a.v).localeCompare(String(b.v));
  if (ta === "t" && "disabled" in a && "disabled" in b) return Number(a.disabled) - Number(b.disabled);
  return 0;
}
__name(compare2, "compare");
var validDay = /* @__PURE__ */ __name((s) => typeof s === "string" && /^20\d{2}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")), "validDay");
var validMetricQuestion = /* @__PURE__ */ __name((s) => typeof s === "string" && s.length <= 150 && /^[a-z][a-z0-9-]{1,17}:[A-Za-z0-9:_-]{1,130}$/.test(s), "validMetricQuestion");
function cleanMetrics(raw2) {
  const result = {};
  if (!own(raw2)) return result;
  const min = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const max = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  for (const [day2, row] of Object.entries(raw2).slice(0, 100)) {
    if (!validDay(day2) || day2 < min || day2 > max || !own(row)) continue;
    const seconds = {};
    for (const [device, n] of Object.entries(own(row.seconds) ? row.seconds : {}).slice(0, 30))
      if (validDevice(device) && device.length > 0 && Number.isSafeInteger(n) && n >= 0 && n <= 86400)
        seconds[device] = n;
    const questions = [...new Set((Array.isArray(row.questions) ? row.questions : []).slice(0, 3e3).filter(validMetricQuestion))].sort();
    result[day2] = { seconds, questions };
  }
  return result;
}
__name(cleanMetrics, "cleanMetrics");
function mergeMetrics(a, b) {
  const out = {};
  for (const day2 of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])) {
    const first = a[day2] || { seconds: {}, questions: [] };
    const second = b[day2] || { seconds: {}, questions: [] };
    const seconds = { ...first.seconds };
    for (const [device, value] of Object.entries(second.seconds))
      seconds[device] = Math.max(seconds[device] || 0, value);
    const secondEntries = Object.entries(seconds);
    const cappedSeconds = secondEntries.length > 30 ? Object.fromEntries(secondEntries.sort((x, y) => y[1] - x[1]).slice(0, 30)) : seconds;
    const questions = [.../* @__PURE__ */ new Set([...first.questions, ...second.questions])].sort();
    if (questions.length > 3e3) throw new Error("\u6BCF\u65E5\u9898\u76EE\u7EDF\u8BA1\u8D85\u51FA\u989D\u5EA6");
    out[day2] = { seconds: cappedSeconds, questions };
  }
  return out;
}
__name(mergeMetrics, "mergeMetrics");
function parseSnapshot(raw2) {
  if (!own(raw2)) return { records: {}, reading: {}, controls: {}, metrics: {} };
  const records = {}, reading = {}, controls = {};
  for (const [course, answers] of Object.entries(own(raw2.records) ? raw2.records : {})) {
    if (!validCourse(course) || !own(answers)) continue;
    const entries = {};
    for (const [id, r] of Object.entries(answers).slice(0, 5e3)) {
      if (!validQuestion(id) || !own(r) || !(r.v === null || ["right", "wrong", "revealed"].includes(r.v)) || !validTime(r.t) || !validDevice(r.d)) continue;
      entries[id] = { v: r.v, t: r.t, d: r.d };
    }
    records[course] = entries;
  }
  for (const [route, r] of Object.entries(own(raw2.reading) ? raw2.reading : {}).slice(0, 500)) {
    if (!validRoute(route) || !own(r) || !validTime(r.updated) || !validDevice(r.d)) continue;
    reading[route] = {
      percent: Math.min(100, Math.max(0, Number(r.percent) || 0)),
      y: Math.min(2e6, Math.max(0, Number(r.y) || 0)),
      section: typeof r.section === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(r.section) ? r.section : null,
      title: typeof r.title === "string" ? r.title.slice(0, 90) : "",
      updated: r.updated,
      d: r.d
    };
  }
  for (const [course, c] of Object.entries(own(raw2.controls) ? raw2.controls : {})) {
    if (!validCourse(course) || !own(c) || typeof c.disabled !== "boolean" || !validTime(c.t) || !validDevice(c.d)) continue;
    controls[course] = { disabled: c.disabled, t: c.t, d: c.d };
  }
  return { records, reading, controls, metrics: cleanMetrics(raw2.metrics) };
}
__name(parseSnapshot, "parseSnapshot");
function mergeSnapshots(a, b) {
  const out = { records: {}, reading: {}, controls: {}, metrics: mergeMetrics(a.metrics || {}, b.metrics || {}) };
  for (const course of /* @__PURE__ */ new Set([...Object.keys(a.controls), ...Object.keys(b.controls)])) {
    const x = a.controls[course], y = b.controls[course];
    out.controls[course] = compare2(x, y) >= 0 ? x : y;
  }
  for (const course of /* @__PURE__ */ new Set([...Object.keys(a.records), ...Object.keys(b.records)])) {
    if (out.controls[course]?.disabled) continue;
    const answers = {};
    for (const id of /* @__PURE__ */ new Set([...Object.keys(a.records[course] || {}), ...Object.keys(b.records[course] || {})])) {
      const x = a.records[course]?.[id], y = b.records[course]?.[id];
      answers[id] = compare2(x, y) >= 0 ? x : y;
    }
    out.records[course] = answers;
  }
  for (const route of /* @__PURE__ */ new Set([...Object.keys(a.reading), ...Object.keys(b.reading)])) {
    const course = route.split("/")[1];
    if (out.controls[course]?.disabled) continue;
    const x = a.reading[route], y = b.reading[route];
    out.reading[route] = compare2(x, y, "updated") >= 0 ? x : y;
  }
  if (Object.values(out.records).reduce((n, v) => n + Object.keys(v).length, 0) > 6e3)
    throw new Error("\u5B66\u4E60\u8BB0\u5F55\u8D85\u51FA\u5F53\u524D\u670D\u52A1\u7684 6000 \u9898\u989D\u5EA6");
  if (Object.keys(out.reading).length > 500)
    throw new Error("\u9605\u8BFB\u4F4D\u7F6E\u8D85\u51FA\u5F53\u524D\u670D\u52A1\u7684 500 \u6761\u989D\u5EA6");
  return out;
}
__name(mergeSnapshots, "mergeSnapshots");
var empty = /* @__PURE__ */ __name(() => ({ records: {}, reading: {}, controls: {}, metrics: {} }), "empty");
function userId(c) {
  const id = c.get("user")?.id;
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error("\u7528\u6237\u8EAB\u4EFD\u65E0\u6548");
  return id;
}
__name(userId, "userId");
function send6(c, p, status = 200) {
  c.header("Cache-Control", "no-store");
  return c.json(p, status);
}
__name(send6, "send");
function registerSiteSyncRoutes(app2) {
  app2.post("/api/site-sync/exchange", async (c) => {
    let id;
    try {
      id = userId(c);
    } catch {
      return send6(c, { error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    }
    const length = Number(c.req.header("content-length") || 0);
    if (length > 22e4) return send6(c, { error: "\u540C\u6B65\u6570\u636E\u8D85\u8FC7 220 KB \u4E0A\u9650" }, 413);
    let input;
    try {
      const text2 = await c.req.text();
      if (text2.length > 22e4) return send6(c, { error: "\u540C\u6B65\u6570\u636E\u8FC7\u5927" }, 413);
      input = parseSnapshot(JSON.parse(text2));
    } catch {
      return send6(c, { error: "\u8BF7\u6C42 JSON \u65E0\u6548" }, 400);
    }
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const prior = await c.env.DB.prepare("SELECT payload, version FROM SiteSyncState WHERE user_id=?").bind(id).first();
        const old = prior ? parseSnapshot(JSON.parse(prior.payload)) : empty();
        const merged = mergeSnapshots(old, input);
        const payload = JSON.stringify(merged);
        if (payload.length > 19e4) return send6(c, { error: "\u4E91\u7AEF\u8BB0\u5F55\u8D85\u8FC7\u5355\u7528\u6237 190 KB \u4E0A\u9650\uFF0C\u8BF7\u6E05\u7406\u8BB0\u5F55\u6216\u5148\u5BFC\u51FA\u5907\u4EFD" }, 413);
        if (prior && payload === JSON.stringify(old))
          return send6(c, { success: true, version: prior.version, ...merged });
        if (!prior) {
          const created = await c.env.DB.prepare(
            "INSERT INTO SiteSyncState(user_id,payload,version,updated_at) VALUES (?,?,1,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO NOTHING"
          ).bind(id, payload).run();
          if (created.meta?.changes === 1) return send6(c, { success: true, version: 1, ...merged });
        } else {
          const changed = await c.env.DB.prepare(
            "UPDATE SiteSyncState SET payload=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND version=?"
          ).bind(payload, id, prior.version).run();
          if (changed.meta?.changes === 1) return send6(c, { success: true, version: prior.version + 1, ...merged });
        }
      }
      return send6(c, { error: "\u540C\u65F6\u5B58\u5728\u591A\u4E2A\u540C\u6B65\u66F4\u65B0\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 409);
    } catch (err) {
      if (String(err?.message || err).includes("\u989D\u5EA6")) return send6(c, { error: err.message }, 413);
      console.error("[Site Sync]", err);
      return send6(c, { error: "\u4E91\u7AEF\u540C\u6B65\u6682\u4E0D\u53EF\u7528" }, 500);
    }
  });
  app2.post("/api/site-sync/course", async (c) => {
    let id;
    try {
      id = userId(c);
    } catch {
      return send6(c, { error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    }
    let input;
    try {
      input = await c.req.json();
    } catch {
      return send6(c, { error: "\u65E0\u6548 JSON" }, 400);
    }
    if (!validCourse(input?.course) || typeof input?.disabled !== "boolean" || !validTime(input?.t) || !validDevice(input?.d))
      return send6(c, { error: "\u65E0\u6548\u7684\u8BFE\u7A0B\u8BBE\u7F6E" }, 400);
    const patch = { records: {}, reading: {}, controls: { [input.course]: { disabled: input.disabled, t: input.t, d: input.d } } };
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const prev = await c.env.DB.prepare("SELECT payload,version FROM SiteSyncState WHERE user_id=?").bind(id).first();
        const merged = mergeSnapshots(prev ? parseSnapshot(JSON.parse(prev.payload)) : empty(), patch);
        const body2 = JSON.stringify(merged);
        const result = prev ? await c.env.DB.prepare("UPDATE SiteSyncState SET payload=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND version=?").bind(body2, id, prev.version).run() : await c.env.DB.prepare("INSERT INTO SiteSyncState(user_id,payload,version,updated_at) VALUES(?,?,1,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO NOTHING").bind(id, body2).run();
        if (result.meta?.changes === 1) return send6(c, { success: true, control: merged.controls[input.course] });
      }
      return send6(c, { error: "\u5E76\u53D1\u4FEE\u6539\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5" }, 409);
    } catch (err) {
      console.error("[Site Sync control]", err);
      return send6(c, { error: "\u8BFE\u7A0B\u8BBE\u7F6E\u66F4\u65B0\u5931\u8D25" }, 500);
    }
  });
  app2.delete("/api/site-sync", async (c) => {
    let id;
    try {
      id = userId(c);
    } catch {
      return send6(c, { error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    }
    try {
      await c.env.DB.prepare("DELETE FROM SiteSyncState WHERE user_id=?").bind(id).run();
      return send6(c, { success: true });
    } catch (err) {
      console.error("[Site Sync delete]", err);
      return send6(c, { error: "\u6E05\u9664\u4E91\u7AEF\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528" }, 503);
    }
  });
}
__name(registerSiteSyncRoutes, "registerSiteSyncRoutes");

// src/password-reset.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var GENERIC = "\u5982\u679C\u90AE\u7BB1\u5BF9\u5E94\u5DF2\u6CE8\u518C\u7684\u8D26\u53F7\uFF0C\u9A8C\u8BC1\u7801\u5C06\u53D1\u9001\u5230\u8BE5\u90AE\u7BB1\uFF0C\u8BF7\u6CE8\u610F\u67E5\u6536\uFF08\u5305\u62EC\u5783\u573E\u90AE\u4EF6\uFF09\u3002";
var CODE_LIFE_MS = 10 * 60 * 1e3;
var RESEND_MS = 60 * 1e3;
var WINDOW_MS = 60 * 60 * 1e3;
var MAX_EMAILS_PER_USER = 3;
var MAX_REQUESTS_PER_IP = 10;
var MAX_GUESSES = 5;
var noStore = /* @__PURE__ */ __name((c, body2, status = 200) => {
  c.header("Cache-Control", "no-store");
  return c.json(body2, status);
}, "noStore");
var generic = /* @__PURE__ */ __name((c) => noStore(c, { success: true, message: GENERIC }), "generic");
var validEmail = /* @__PURE__ */ __name((value) => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "validEmail");
var validPassword = /* @__PURE__ */ __name((value) => typeof value === "string" && value.length >= 8 && value.length <= 128, "validPassword");
var validCode = /* @__PURE__ */ __name((value) => typeof value === "string" && /^\d{6}$/.test(value), "validCode");
async function hmac(secret, value) {
  if (!secret) throw new Error("\u672A\u914D\u7F6E JWT_SECRET");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hmac, "hmac");
function secureCode() {
  const sample = new Uint32Array(1);
  const ceiling = Math.floor(4294967296 / 1e6) * 1e6;
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= ceiling);
  return String(sample[0] % 1e6).padStart(6, "0");
}
__name(secureCode, "secureCode");
function sameHash(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
__name(sameHash, "sameHash");
function resetReplyError(c) {
  return noStore(c, { error: "\u9A8C\u8BC1\u7801\u9519\u8BEF\u3001\u5DF2\u8FC7\u671F\u6216\u5C1D\u8BD5\u6B21\u6570\u8FC7\u591A\uFF0C\u8BF7\u91CD\u65B0\u7533\u8BF7" }, 400);
}
__name(resetReplyError, "resetReplyError");
function registerPasswordResetRoutes(app2, { sendMail, invalidateRegisteredCount: invalidateRegisteredCount2 = /* @__PURE__ */ __name(() => {
}, "invalidateRegisteredCount"), invalidateAuthState: invalidateAuthState2 = /* @__PURE__ */ __name(() => {
}, "invalidateAuthState") } = {}) {
  app2.post("/api/password-reset/request", async (c) => {
    let email;
    try {
      const body2 = await c.req.json();
      email = typeof body2?.email === "string" ? body2.email.trim() : "";
    } catch {
      return noStore(c, { error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
    }
    if (!validEmail(email)) return noStore(c, { error: "\u8BF7\u8F93\u5165\u6709\u6548\u7684\u90AE\u7BB1\u5730\u5740" }, 400);
    try {
      const now = Date.now(), start = now - now % WINDOW_MS;
      const ip = c.req.header("cf-connecting-ip") || "unknown";
      const ipKey = await hmac(c.env.JWT_SECRET, "password-reset-ip:" + ip);
      await c.env.DB.prepare(`
        INSERT INTO PasswordResetIpRate(ip_hash,window_start,requests)
        VALUES(?,?,1)
        ON CONFLICT(ip_hash) DO UPDATE SET
          requests=CASE WHEN window_start<? THEN 1 ELSE requests+1 END,
          window_start=CASE WHEN window_start<? THEN excluded.window_start ELSE window_start END
      `).bind(ipKey, start, start, start).run();
      const rate = await c.env.DB.prepare(
        "SELECT requests FROM PasswordResetIpRate WHERE ip_hash=?"
      ).bind(ipKey).first();
      if ((rate?.requests || 0) > MAX_REQUESTS_PER_IP) {
        console.info("[Password reset] IP rate limited");
        return generic(c);
      }
      const users = await c.env.DB.prepare(
        "SELECT id,email,email_verified FROM Users WHERE lower(email)=lower(?) LIMIT 2"
      ).bind(email).all();
      if (users.results.length !== 1) {
        console.info("[Password reset] No unique account match");
        return generic(c);
      }
      const user = users.results[0];
      const code = secureCode();
      const codeHash = await hmac(c.env.JWT_SECRET, "password-reset-code:" + user.id + ":" + code);
      const reservation = await c.env.DB.prepare(`
        INSERT INTO PasswordResetRequests
          (user_id,code_hash,expires_at,attempts,last_sent_at,window_start,window_count)
        VALUES(?,?,?,0,?,?,1)
        ON CONFLICT(user_id) DO UPDATE SET
          code_hash=excluded.code_hash,expires_at=excluded.expires_at,
          attempts=0,last_sent_at=excluded.last_sent_at,
          window_count=CASE WHEN PasswordResetRequests.window_start=excluded.window_start
            THEN PasswordResetRequests.window_count+1 ELSE 1 END,
          window_start=excluded.window_start
        WHERE PasswordResetRequests.last_sent_at<=?
          AND (PasswordResetRequests.window_start<excluded.window_start
            OR (PasswordResetRequests.window_start=excluded.window_start AND PasswordResetRequests.window_count<?))
      `).bind(user.id, codeHash, now + CODE_LIFE_MS, now, start, now - RESEND_MS, MAX_EMAILS_PER_USER).run();
      if (reservation.meta.changes !== 1) {
        console.info("[Password reset] Account rate limited");
        return generic(c);
      }
      const from = verificationMailFrom(c.env);
      const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;line-height:1.7"><h2>Question-Bank \u5BC6\u7801\u91CD\u7F6E\u9A8C\u8BC1\u7801</h2><p>\u60A8\u6B63\u5728\u4E3A Question-Bank\uFF08J's \u901A\u884C\u8BC1\uFF09\u8D26\u53F7\u627E\u56DE\u5BC6\u7801\u3002\u5C1A\u672A\u9A8C\u8BC1\u7684\u8D26\u53F7\u4E5F\u53EF\u4F7F\u7528\u6B64\u9A8C\u8BC1\u7801\u5B8C\u6210\u90AE\u7BB1\u9A8C\u8BC1\u3002\u9A8C\u8BC1\u7801\u5982\u4E0B\uFF1A</p><p style="font-size:28px;letter-spacing:6px;font-weight:bold">` + code + "</p><p>\u9A8C\u8BC1\u7801\u6709\u6548\u671F\u4E3A 10 \u5206\u949F\uFF0C\u8BF7\u52FF\u8F6C\u53D1\u3002\u5982\u975E\u672C\u4EBA\u64CD\u4F5C\uFF0C\u8BF7\u5FFD\u7565\u6B64\u90AE\u4EF6\u3002</p></div>";
      const mail = { from, to: user.email, subject: "\u3010Question-Bank\u3011\u5BC6\u7801\u91CD\u7F6E\u9A8C\u8BC1\u7801", html };
      let accepted = false;
      try {
        const result = await (sendMail ? sendMail(mail) : sendVerificationMail(c.env, mail));
        accepted = !result?.error && !!result?.data?.id;
      } catch {
        console.error("[Password reset] Email transport exception");
      }
      if (!accepted) {
        console.error("[Password reset] Email not accepted");
        await c.env.DB.prepare(`
          UPDATE PasswordResetRequests SET expires_at=0,last_sent_at=0,
            window_count=MAX(window_count-1,0)
          WHERE user_id=? AND code_hash=?
        `).bind(user.id, codeHash).run();
      } else console.info("[Password reset] Email accepted");
      return generic(c);
    } catch (err) {
      console.error("[Password reset] Request failed");
      return noStore(c, { error: "\u90AE\u4EF6\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5" }, 503);
    }
  });
  app2.post("/api/password-reset/confirm", async (c) => {
    let input;
    try {
      input = await c.req.json();
    } catch {
      return noStore(c, { error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
    }
    const email = typeof input?.email === "string" ? input.email.trim() : "";
    const code = input?.code, password = input?.newPassword;
    if (!validEmail(email) || !validCode(code))
      return noStore(c, { error: "\u8BF7\u8F93\u5165\u6B63\u786E\u7684\u90AE\u7BB1\u5730\u5740\u548C\u516D\u4F4D\u9A8C\u8BC1\u7801" }, 400);
    if (!validPassword(password))
      return noStore(c, { error: "\u65B0\u5BC6\u7801\u5FC5\u987B\u4E3A 8 \u81F3 128 \u4E2A\u5B57\u7B26" }, 400);
    try {
      const users = await c.env.DB.prepare(
        "SELECT id,email_verified FROM Users WHERE lower(email)=lower(?) LIMIT 2"
      ).bind(email).all();
      if (users.results.length !== 1) return resetReplyError(c);
      const id = users.results[0].id, now = Date.now();
      const row = await c.env.DB.prepare(
        "UPDATE PasswordResetRequests SET attempts=attempts+1 WHERE user_id=? AND expires_at>? AND attempts<? RETURNING code_hash,expires_at,attempts"
      ).bind(id, now, MAX_GUESSES).first();
      if (!row || row.expires_at <= now) return resetReplyError(c);
      const expected = await hmac(c.env.JWT_SECRET, "password-reset-code:" + id + ":" + code);
      if (!sameHash(row.code_hash, expected)) {
        return resetReplyError(c);
      }
      const hash2 = await bcryptjs_default.hash(password, 10);
      const confirmedAt = Date.now();
      const proof = `EXISTS (SELECT 1 FROM PasswordResetRequests
        WHERE user_id=? AND code_hash=? AND expires_at>? AND attempts<=?)`;
      const result = await c.env.DB.batch([
        c.env.DB.prepare(`
          DELETE FROM AccountConsents WHERE user_id=?
          AND EXISTS (SELECT 1 FROM Users WHERE id=? AND lower(email)=lower(?)
            AND COALESCE(email_verified,0)=0)
          AND ${proof}
        `).bind(id, id, email, id, expected, confirmedAt, MAX_GUESSES),
        c.env.DB.prepare(`
          UPDATE Users SET password_hash=?,salt=NULL,is_legacy=0,
              email_verified=1,verification_code=NULL,code_expires_at=NULL,
              token_version=COALESCE(token_version,0)+1
          WHERE id=? AND lower(email)=lower(?) AND ${proof}
        `).bind(hash2, id, email, id, expected, confirmedAt, MAX_GUESSES),
        c.env.DB.prepare(
          "DELETE FROM PasswordResetRequests WHERE user_id=? AND code_hash=?"
        ).bind(id, expected)
      ]);
      if (result[1]?.meta?.changes !== 1) return resetReplyError(c);
      invalidateAuthState2(id);
      if (Number(users.results[0].email_verified || 0) === 0) invalidateRegisteredCount2(c.env.DB);
      return noStore(c, { success: true, message: "\u90AE\u7BB1\u5DF2\u9A8C\u8BC1\uFF0C\u5BC6\u7801\u5DF2\u4FEE\u6539\u6210\u529F\uFF0C\u8BF7\u4F7F\u7528\u65B0\u5BC6\u7801\u91CD\u65B0\u767B\u5F55\uFF1B\u5982\u5C1A\u672A\u5B8C\u6210\u9690\u79C1\u6388\u6743\uFF0C\u8BF7\u5728\u767B\u5F55\u540E\u786E\u8BA4\u3002" });
    } catch (err) {
      console.error("[Password reset] Confirm failed");
      return noStore(c, { error: "\u5BC6\u7801\u91CD\u7F6E\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 503);
    }
  });
}
__name(registerPasswordResetRoutes, "registerPasswordResetRoutes");

// src/login-identifier.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
async function authenticateLoginIdentifier(db, identifier, password, verifyPassword) {
  if (typeof identifier !== "string" || typeof password !== "string" || !password) return null;
  const account = identifier.trim();
  if (!account) return null;
  const candidates = [];
  const byUsername = await db.prepare("SELECT * FROM Users WHERE username = ?").bind(account).first();
  if (byUsername) candidates.push(byUsername);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account)) {
    const { results } = await db.prepare("SELECT * FROM Users WHERE lower(email) = lower(?) LIMIT 2").bind(account).all();
    if (results.length === 1 && Number(results[0].email_verified) === 1 && !candidates.some((user) => user.id === results[0].id)) {
      candidates.push(results[0]);
    }
  }
  const matched = [];
  for (const user of candidates) {
    if (await verifyPassword(user, password)) matched.push(user);
  }
  return matched.length === 1 ? matched[0] : null;
}
__name(authenticateLoginIdentifier, "authenticateLoginIdentifier");

// src/public-interaction.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
function publicInteractionRetired(path) {
  let decoded = String(path);
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
  }
  return /^\/api\/(?:comments|explanations|thread|batch-threads)(?:\/|$)/i.test(decoded);
}
__name(publicInteractionRetired, "publicInteractionRetired");

// src/account-privacy.js
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_performance2();
var POLICY_VERSION = "2026-12-07-v4";
var rightsPaths = /* @__PURE__ */ new Set(["/api/account/privacy", "/api/account/privacy/withdraw", "/api/account/export", "/api/account/delete"]);
var isAccountRightsPath = /* @__PURE__ */ __name((path) => rightsPaths.has(path), "isAccountRightsPath");
function privacyStatus(row) {
  const withdrawn = !!row?.withdrawn_at && !row?.resumed_at;
  const accountAccepted = !withdrawn && row?.policy_version === POLICY_VERSION && !!row?.terms_accepted_at && !!row?.transfer_accepted_at;
  const mode = accountAccepted && ["local", "cloud"].includes(row?.mode) ? row.mode : null;
  const accepted = !!mode;
  return { version: POLICY_VERSION, accountAccepted, accepted, mode, cloudSync: mode === "cloud", shareStats: accepted && Number(row?.share_stats) === 1, statsEpoch: accepted && Number(row?.share_stats) === 1 ? row.stats_epoch : null, state: withdrawn ? "withdrawn" : accepted ? "accepted" : accountAccepted ? "pending" : row?.policy_version ? "outdated" : "pending", consent: row?.policy_version ? { policy_version: row.policy_version, terms_accepted_at: row.terms_accepted_at, transfer_accepted_at: row.transfer_accepted_at } : null, withdrawal: row?.withdrawn_at ? { scope: row.scope, withdrawn_at: row.withdrawn_at, resumed_at: row.resumed_at || null } : null };
}
__name(privacyStatus, "privacyStatus");
async function readPrivacyStatus(db, uid) {
  const row = await db.prepare(`SELECT a.policy_version,a.terms_accepted_at,a.transfer_accepted_at,w.scope,w.withdrawn_at,w.resumed_at,p.mode,p.share_stats,p.stats_epoch
 FROM Users u LEFT JOIN AccountConsents a ON a.user_id=u.id
 LEFT JOIN AccountPrivacyWithdrawals w ON w.user_id=u.id LEFT JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=?`).bind(uid).first();
  return privacyStatus(row);
}
__name(readPrivacyStatus, "readPrivacyStatus");
var exportSections = {
  profile: ["Users", "id,username,email,email_verified,created_at", "id"],
  consent: ["AccountConsents", "policy_version,terms_accepted_at,transfer_accepted_at", "user_id"],
  withdrawal: ["AccountPrivacyWithdrawals", "scope,withdrawn_at,resumed_at", "user_id"],
  progress: ["UserProgress", "brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history,updated_at", "user_id"],
  learning: ["LearningEvents", "subject,event_id,payload", "user_id"],
  studyTime: ["StudyTimeDays", "day,payload", "user_id"],
  siteSync: ["SiteSyncState", "payload,version,updated_at", "user_id"],
  attempts: ["QuestionAttemptReceipts", "attempt_id,question_id,question_title,category,is_correct,answer_key", "user_id"],
  comments: ["Comments", "id,question_id,content,created_at", "user_id"],
  explanations: ["Explanations", "id,question_id,content,created_at", "user_id"],
  commentLikes: ["CommentLikes", "comment_id,created_at", "user_id"],
  explanationLikes: ["ExplanationLikes", "explanation_id,created_at", "user_id"],
  preferences: ["AccountLearningPreferences", "mode,share_stats,updated_at", "user_id"],
  presence: ["UserPresence", "last_seen", "user_id"],
  bankContributions: ["BankContributions", "id,name,contributor,question_count,payload,status,pr_number,created_at,updated_at", "user_id"],
  privateBankGrants: ["PrivateBankGrants", "bank_id,invite_id,granted_at,revoked_at", "user_id"],
  privateBankCorrections: ["PrivateBankCorrections", "id,bank_id,question_id,kind,status,bank_version,created_at,updated_at", "user_id"],
  corrections: ["QuestionCorrections", "id,subject,question_id,stem,original,proposed,reason,contributor,status,pr_number,created_at,updated_at", "user_id"],
  feedback: ["SiteFeedback", "id,type,title,description,steps,page_path,environment,contributor,status,issue_number,created_at,updated_at", "user_id"]
};
var accountExportSections = Object.keys(exportSections);
var validConsent = /* @__PURE__ */ __name((b) => b?.policyVersion === POLICY_VERSION && b.consent === true && b.transferConsent === true, "validConsent");
function consentStatement(db, username, email, code) {
  return db.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
    SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users
    WHERE username=? AND lower(email)=lower(?) AND email_verified=0 AND verification_code=?
    ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
      terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION, username, email, code);
}
__name(consentStatement, "consentStatement");
function registerAccountPrivacyRoutes(app2, { bcrypt, verifyLegacyPassword: verifyLegacyPassword2, invalidateRegisteredCount: invalidateRegisteredCount2 = /* @__PURE__ */ __name(() => {
}, "invalidateRegisteredCount"), invalidateAuthState: invalidateAuthState2 = /* @__PURE__ */ __name(() => {
}, "invalidateAuthState") }) {
  const send7 = /* @__PURE__ */ __name((c, body2, status = 200) => {
    c.header("Cache-Control", "no-store");
    return c.json(body2, status);
  }, "send");
  const id = /* @__PURE__ */ __name((c) => c.get("user")?.id, "id");
  const validId = /* @__PURE__ */ __name((uid) => Number.isSafeInteger(uid) && uid > 0, "validId");
  app2.get("/api/account/privacy", async (c) => {
    if (!validId(id(c))) return send7(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    try {
      return send7(c, await readPrivacyStatus(c.env.DB, id(c)));
    } catch {
      return send7(c, { error: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u534F\u8BAE\u72B6\u6001" }, 503);
    }
  });
  app2.post("/api/account/privacy", async (c) => {
    const uid = id(c);
    if (!validId(uid)) return send7(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send7(c, { error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
    }
    if (body2?.policyVersion !== POLICY_VERSION || !["local", "cloud"].includes(body2.mode) || typeof body2.shareStats !== "boolean") return send7(c, { error: "\u8BF7\u9009\u62E9\u5B66\u4E60\u6570\u636E\u4FDD\u5B58\u65B9\u5F0F\u53CA\u7EDF\u8BA1\u8D21\u732E\u8BBE\u7F6E" }, 400);
    try {
      const db = c.env.DB;
      const previous = await readPrivacyStatus(db, uid);
      if (!previous.accountAccepted && !validConsent(body2)) return send7(c, { error: "\u8BF7\u5148\u786E\u8BA4\u8D26\u53F7\u5FC5\u8981\u5904\u7406\u53CA\u5355\u72EC\u7684\u5883\u5916\u5904\u7406\u8BF4\u660E" }, 400);
      const statements = [];
      if (!previous.accountAccepted) statements.push(
        db.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
        SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users WHERE id=? AND email_verified=1
        ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
        terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION, uid),
        db.prepare("UPDATE AccountPrivacyWithdrawals SET resumed_at=CURRENT_TIMESTAMP WHERE user_id=? AND resumed_at IS NULL").bind(uid)
      );
      statements.push(db.prepare(`INSERT INTO AccountLearningPreferences(user_id,mode,share_stats,stats_epoch,updated_at) SELECT id,?,?,?,CURRENT_TIMESTAMP FROM Users WHERE id=? AND email_verified=1 ON CONFLICT(user_id) DO UPDATE SET mode=excluded.mode,share_stats=excluded.share_stats,stats_epoch=CASE WHEN AccountLearningPreferences.share_stats=1 AND excluded.share_stats=1 THEN AccountLearningPreferences.stats_epoch ELSE excluded.stats_epoch END,updated_at=excluded.updated_at`).bind(body2.mode, body2.shareStats ? 1 : 0, body2.shareStats ? crypto.randomUUID() : null, uid));
      const index = statements.length - 1;
      if (body2.mode === "local") statements.push(db.prepare("DELETE FROM UserPresence WHERE user_id=?").bind(uid));
      const results = await db.batch(statements);
      if (results[index].meta.changes !== 1) return send7(c, { error: "\u8D26\u53F7\u4E0D\u5B58\u5728" }, 401);
      invalidateAuthState2(uid);
      return send7(c, { success: true, ...await readPrivacyStatus(db, uid) });
    } catch {
      return send7(c, { error: "\u4FDD\u5B58\u534F\u8BAE\u72B6\u6001\u5931\u8D25" }, 503);
    }
  });
  app2.post("/api/account/privacy/withdraw", async (c) => {
    const uid = id(c);
    if (!validId(uid)) return send7(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send7(c, { error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
    }
    if (body2?.confirm !== true || !["all", "transfer"].includes(body2.scope)) return send7(c, { error: "\u8BF7\u786E\u8BA4\u64A4\u56DE\u8303\u56F4" }, 400);
    try {
      const db = c.env.DB;
      const [result] = await db.batch([
        db.prepare(`INSERT INTO AccountPrivacyWithdrawals(user_id,scope,withdrawn_at,resumed_at)
          SELECT id,?,CURRENT_TIMESTAMP,NULL FROM Users WHERE id=? AND email_verified=1
          ON CONFLICT(user_id) DO UPDATE SET
            scope=CASE WHEN resumed_at IS NULL AND scope='all' THEN 'all' ELSE excluded.scope END,
            withdrawn_at=CASE WHEN resumed_at IS NULL THEN withdrawn_at ELSE excluded.withdrawn_at END,resumed_at=NULL`).bind(body2.scope, uid),
        db.prepare("DELETE FROM UserPresence WHERE user_id=?").bind(uid),
        db.prepare("DELETE FROM AccountLearningPreferences WHERE user_id=?").bind(uid),
        db.prepare("UPDATE BankContributions SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("DELETE FROM BankContributionChunks WHERE contribution_id IN (SELECT id FROM BankContributions WHERE user_id=? AND status='cancelled')").bind(uid),
        db.prepare("UPDATE QuestionCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("UPDATE SiteFeedback SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("UPDATE PrivateBankCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status='open'").bind(uid)
      ]);
      if (result.meta.changes !== 1) return send7(c, { error: "\u8D26\u53F7\u4E0D\u5B58\u5728" }, 401);
      invalidateAuthState2(uid);
      return send7(c, { success: true, ...await readPrivacyStatus(db, uid) });
    } catch {
      return send7(c, { error: "\u64A4\u56DE\u672A\u786E\u8BA4\u6210\u529F\uFF0C\u8BF7\u91CD\u8BD5" }, 503);
    }
  });
  app2.get("/api/account/export", async (c) => {
    const uid = id(c);
    if (!validId(uid)) return send7(c, { error: "\u8BF7\u5148\u767B\u5F55" }, 401);
    const section = c.req.query("section");
    if (!section) return send7(c, { sections: accountExportSections });
    if (!Object.hasOwn(exportSections, section)) return send7(c, { error: "\u65E0\u6548\u5BFC\u51FA\u7C7B\u522B" }, 400);
    const cursor = Number(c.req.query("cursor") || 0);
    if (!Number.isSafeInteger(cursor) || cursor < 0) return send7(c, { error: "\u65E0\u6548\u6E38\u6807" }, 400);
    const [table, cols, owner] = exportSections[section];
    const pageSize = section === "bankContributions" ? 2 : 25;
    try {
      const result = await c.env.DB.prepare("SELECT rowid AS export_cursor," + cols + " FROM " + table + " WHERE " + owner + "=? AND rowid>? ORDER BY rowid LIMIT ?").bind(uid, cursor, pageSize).all();
      const rows = result.results || [];
      let items = rows.map(({ export_cursor, ...row }) => row);
      if (section === "bankContributions" && rows.length) {
        const chunkResults = await c.env.DB.batch(rows.map((row) => c.env.DB.prepare(
          "SELECT chunk_index,question_count,payload,payload_bytes,sha256 FROM BankContributionChunks WHERE contribution_id=? ORDER BY chunk_index"
        ).bind(row.id)));
        items = items.map((row, index) => ({ ...row, chunks: chunkResults[index]?.results || [] }));
      }
      return send7(c, { section, items, nextCursor: rows.length === pageSize ? rows.at(-1).export_cursor : null });
    } catch {
      return send7(c, { error: "\u6570\u636E\u5BFC\u51FA\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5" }, 503);
    }
  });
  app2.post("/api/account/delete", async (c) => {
    const uid = id(c);
    if (!validId(uid)) return send7(c, { error: "\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
    let body2;
    try {
      body2 = await c.req.json();
    } catch {
      return send7(c, { error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
    }
    if (body2?.confirm !== true || typeof body2.password !== "string" || !body2.password || body2.password.length > 4096) return send7(c, { error: "\u8BF7\u786E\u8BA4\u6CE8\u9500\u5E76\u8F93\u5165\u5F53\u524D\u5BC6\u7801" }, 400);
    const db = c.env.DB;
    try {
      const now = Date.now(), window2 = Math.floor(now / 9e5) * 9e5;
      const rate = await db.prepare(`INSERT INTO AccountDeleteRate(user_id,window_start,attempts)
        SELECT id,?,1 FROM Users WHERE id=? AND email_verified=1
        ON CONFLICT(user_id) DO UPDATE SET attempts=CASE WHEN window_start<excluded.window_start THEN 1 ELSE attempts+1 END,
          window_start=MAX(window_start,excluded.window_start) RETURNING attempts`).bind(window2, uid).first();
      if (!rate) return send7(c, { error: "\u8D26\u53F7\u4E0D\u5B58\u5728\u6216\u767B\u5F55\u5931\u6548" }, 401);
      if (rate.attempts > 5) return send7(c, { error: "\u5C1D\u8BD5\u6B21\u6570\u8FC7\u591A\uFF0C\u8BF715\u5206\u949F\u540E\u91CD\u8BD5" }, 429);
      const user = await db.prepare("SELECT id,password_hash,salt,is_legacy,token_version FROM Users WHERE id=? AND email_verified=1").bind(uid).first();
      if (!user || Number(user.token_version || 0) !== Number(c.get("user")?.token_version || 0)) return send7(c, { error: "\u767B\u5F55\u72B6\u6001\u5DF2\u5931\u6548" }, 401);
      const valid = user.is_legacy == 1 || user.salt && user.salt.length > 5 ? verifyLegacyPassword2(body2.password, user.salt, user.password_hash) : await bcrypt.compare(body2.password, user.password_hash);
      if (!valid) return send7(c, { error: "\u5F53\u524D\u5BC6\u7801\u4E0D\u6B63\u786E" }, 403);
      const result = await db.prepare("DELETE FROM Users WHERE id=? AND email_verified=1 AND password_hash=? AND token_version=?").bind(uid, user.password_hash, user.token_version || 0).run();
      if (result.meta.changes !== 1) return send7(c, { error: "\u8D26\u53F7\u72B6\u6001\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u540E\u91CD\u8BD5" }, 409);
      invalidateAuthState2(uid);
      invalidateRegisteredCount2(db);
      return send7(c, { success: true });
    } catch (e) {
      console.error("[Account deletion] operation failed");
      return send7(c, { error: "\u6CE8\u9500\u672A\u786E\u8BA4\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5\u6216\u8054\u7CFB\u7EF4\u62A4\u8005" }, 503);
    }
  });
}
__name(registerAccountPrivacyRoutes, "registerAccountPrivacyRoutes");

// src/index.js
var app = new Hono3();
var authStateCache = /* @__PURE__ */ new Map();
var AUTH_STATE_CACHE_MS = 2e4;
var AUTH_STATE_STALE_MS = 15 * 6e4;
function cacheAuthState(uid, value) {
  authStateCache.set(String(uid), value);
  if (authStateCache.size > 2e3) authStateCache.delete(authStateCache.keys().next().value);
}
__name(cacheAuthState, "cacheAuthState");
var getJwtSecret = /* @__PURE__ */ __name((env2) => {
  if (!env2?.JWT_SECRET) {
    throw new Error("\u672A\u914D\u7F6E JWT_SECRET \u73AF\u5883\u53D8\u91CF");
  }
  return env2.JWT_SECRET;
}, "getJwtSecret");
var allowedOrigins2 = /* @__PURE__ */ new Set([
  "https://cxcy.junpgle.me",
  "https://qbank.junpgle.me",
  "chrome-extension://ladgbknkfnbpmdfmjffhhbiajjceicip"
]);
function isLocalOrigin(origin) {
  try {
    const url2 = new URL(origin);
    return (url2.protocol === "http:" || url2.protocol === "https:") && (url2.hostname === "localhost" || url2.hostname === "127.0.0.1" || url2.hostname === "[::1]");
  } catch {
    return false;
  }
}
__name(isLocalOrigin, "isLocalOrigin");
app.use("*", cors({
  origin: /* @__PURE__ */ __name((origin) => {
    if (!origin) return "";
    if (allowedOrigins2.has(origin)) {
      return origin;
    }
    if (isLocalOrigin(origin) || isQbankPrPreviewOrigin(origin)) {
      return origin;
    }
    return "";
  }, "origin"),
  allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  exposeHeaders: ["Content-Length", "Retry-After"],
  maxAge: 86400,
  credentials: true
}));
app.use("/api/*", async (c, next) => {
  const url2 = new URL(c.req.url);
  const path = url2.pathname;
  const method = c.req.method;
  if (method === "OPTIONS") return c.text("", 204);
  if (publicInteractionRetired(path)) {
    c.header("Cache-Control", "no-store");
    return c.json({ error: "\u516C\u5F00\u8BC4\u8BBA\u548C\u7528\u6237\u8D21\u732E\u89E3\u6790\u5DF2\u505C\u6B62" }, 410);
  }
  const guardState = await readResourceGuardState(c.env);
  const guardDecision = resourceGuardDecision(path, method, guardState);
  if (guardDecision?.blocked) {
    const protectedResponse = resourceProtectionResponse(guardState);
    c.header("Cache-Control", "no-store");
    c.header("Retry-After", String(protectedResponse.retryAfter));
    return c.json(protectedResponse.body, protectedResponse.status);
  }
  const rateScope = contributionRateScope(path, method);
  if (rateScope) {
    const limited = await checkContributionIp(c, rateScope);
    if (limited) return limited;
  }
  const publicPaths = [
    "/api/login",
    "/api/register",
    "/api/onlineCount",
    "/api/site-metrics/visit",
    "/api/site-metrics",
    "/api/resource-status",
    "/api/verify-email",
    "/api/password-reset/request",
    "/api/password-reset/confirm",
    "/api/getWrongQuestionRanking",
    "/api/recoverOutageStats",
    "/api/SystemConfig",
    "/api/announcements",
    "/api/correction-jobs",
    "/api/feedback-jobs",
    "/api/bank-contribution-jobs"
  ];
  if (publicPaths.includes(path) || method === "GET" && (path === "/api/private-banks/catalog" || /^\/api\/private-banks\/[a-z0-9-]{1,48}\/trial$/.test(path))) {
    return await next();
  }
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "\u672A\u6388\u6743: \u7F3A\u5C11 Token" }, 401);
  }
  let jwtSecret;
  try {
    jwtSecret = getJwtSecret(c.env);
  } catch (e) {
    console.error(`[Config Error] ${path}: ${e.message}`);
    return c.json({ error: "\u670D\u52A1\u7AEF\u8BA4\u8BC1\u914D\u7F6E\u5F02\u5E38" }, 500);
  }
  const token = authHeader.split(" ")[1];
  let payload;
  try {
    payload = await verify2(token, jwtSecret, "HS256");
  } catch {
    return c.json({ error: "\u8EAB\u4EFD\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
  }
  if (rateScope) {
    const limited = await checkContributionUser(c, rateScope, payload.id);
    if (limited) return limited;
  }
  const uid = payload.id, now = Date.now();
  let authState = authStateCache.get(String(uid));
  if (!authState || now - (authState.retryAt || authState.cachedAt) >= AUTH_STATE_CACHE_MS) {
    try {
      const [account, privacy] = await Promise.all([
        c.env.DB.prepare("SELECT token_version FROM Users WHERE id=? AND email_verified=1").bind(uid).first(),
        readPrivacyStatus(c.env.DB, uid)
      ]);
      if (!account || Number(account.token_version || 0) !== Number(payload.token_version || 0)) {
        authStateCache.delete(String(uid));
        return c.json({ error: "\u767B\u5F55\u72B6\u6001\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
      }
      authState = { tokenVersion: Number(account.token_version || 0), privacy, cachedAt: now, retryAt: now };
      cacheAuthState(uid, authState);
    } catch {
      if (!authState || now - authState.cachedAt >= AUTH_STATE_STALE_MS) {
        return c.json({ error: "\u8EAB\u4EFD\u9A8C\u8BC1\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5", code: "AUTH_BACKEND_UNAVAILABLE" }, 503);
      }
      authState = { ...authState, retryAt: now };
      cacheAuthState(uid, authState);
    }
  }
  if (!authState || Number(authState.tokenVersion) !== Number(payload.token_version || 0)) {
    return c.json({ error: "\u767B\u5F55\u72B6\u6001\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" }, 401);
  }
  c.set("user", payload);
  if (!isAccountRightsPath(path)) {
    const privacy = authState.privacy;
    if (!privacy.accepted) {
      c.header("Cache-Control", "no-store");
      return c.json({ error: "\u8BF7\u5148\u786E\u8BA4\u8D26\u53F7\u534F\u8BAE\u5E76\u9009\u62E9\u5B66\u4E60\u65B9\u5F0F", code: "PRIVACY_CONSENT_REQUIRED", privacy }, 403);
    }
    c.set("privacy", privacy);
    const privateBankContentPath = path === "/api/private-banks" || path.startsWith("/api/private-banks/");
    if (!privacy.cloudSync && !["/api/sync-all", "/api/batchRecord", "/api/question-corrections", "/api/question-corrections/cancel", "/api/bank-contributions", "/api/bank-contributions/append", "/api/bank-contributions/cancel"].includes(path) && !privateBankContentPath) {
      c.header("Cache-Control", "no-store");
      return c.json({ error: "\u5F53\u524D\u4E3A\u672C\u5730\u5B66\u4E60\u6A21\u5F0F\uFF0C\u4E91\u540C\u6B65\u5DF2\u5173\u95ED", code: "CLOUD_SYNC_DISABLED", privacy }, 403);
    }
  }
  await next();
});
function verifyLegacyPassword(plainPassword, salt, targetHash) {
  try {
    let hash2 = createHash("sha512");
    hash2.update(salt);
    hash2.update(plainPassword);
    let value = hash2.digest();
    for (let i = 0; i < 512; i++) {
      hash2 = createHash("sha512");
      hash2.update(value);
      value = hash2.digest();
    }
    const actual = value.toString("base64");
    if (typeof targetHash !== "string" || actual.length !== targetHash.length) return false;
    return timingSafeEqual(Buffer.from(actual, "utf8"), Buffer.from(targetHash, "utf8"));
  } catch (e) {
    return false;
  }
}
__name(verifyLegacyPassword, "verifyLegacyPassword");
function generateCode() {
  const sample = new Uint32Array(1);
  const ceiling = Math.floor(4294967296 / 1e6) * 1e6;
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= ceiling);
  return String(sample[0] % 1e6).padStart(6, "0");
}
__name(generateCode, "generateCode");
function safeParseJsonArray(raw2) {
  try {
    const parsed = JSON.parse(raw2 || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
__name(safeParseJsonArray, "safeParseJsonArray");
function formatProgressRow(row) {
  if (!row) return null;
  return {
    brushedIds: safeParseJsonArray(row.brushed_ids),
    memorizedIds: safeParseJsonArray(row.memorized_ids),
    masteredIds: safeParseJsonArray(row.mastered_ids),
    wrongIds: safeParseJsonArray(row.wrong_ids),
    favoriteIds: safeParseJsonArray(row.favorite_ids),
    history: safeParseJsonArray(row.history)
  };
}
__name(formatProgressRow, "formatProgressRow");
app.post("/api/sync-all", async (c) => {
  let body2;
  try {
    body2 = await c.req.json();
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const user = c.get("user");
    let {
      progress = null,
      progressOps = null,
      heartbeat = true,
      stats = null,
      pullProgress = false,
      checkVersion = false
    } = body2 || {};
    const privacy = c.get("privacy");
    const guardState = await readResourceGuardState(c.env);
    if (guardState.level >= 1) {
      heartbeat = false;
      stats = null;
      checkVersion = false;
    }
    if (!privacy.cloudSync && (progress !== null || progressOps !== null || pullProgress || heartbeat !== false)) return c.json({ error: "\u4E91\u540C\u6B65\u5DF2\u5173\u95ED\uFF0C\u8BF7\u66F4\u65B0\u5BA2\u6237\u7AEF", code: "CLOUD_SYNC_DISABLED", privacy }, 403);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const writeTasks = [];
    let mergedProgress = null, validatedOps = null;
    if (progressOps !== null) {
      try {
        validatedOps = validateOps(progressOps);
      } catch (e) {
        return c.json({ error: e.message }, 400);
      }
      mergedProgress = await mergeUserProgress(c.env.DB, user.id, { ops: validatedOps });
    } else if (progress) {
      mergedProgress = await mergeUserProgress(c.env.DB, user.id, { legacy: progress });
    }
    const attemptStats = prepareAnonymousStats(c.env.DB, stats, privacy.shareStats, privacy.statsEpoch);
    const statsStatements = attemptStats.statements;
    if (statsStatements.length > 0) {
      writeTasks.push(...statsStatements);
    }
    if (heartbeat !== false) {
      writeTasks.push(c.env.DB.prepare(
        "INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?"
      ).bind(user.id, now, now));
    }
    if (writeTasks.length > 0) await c.env.DB.batch(writeTasks);
    const readTasks = [];
    if (pullProgress && mergedProgress === null) {
      readTasks.push(c.env.DB.prepare("SELECT * FROM UserProgress WHERE user_id = ?").bind(user.id));
    }
    if (checkVersion) {
      readTasks.push(c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = 'app_version'"));
    }
    const readResults = readTasks.length ? await c.env.DB.batch(readTasks) : [];
    let idx = 0;
    const responsePayload = { success: true, statsAck: attemptStats.ack };
    responsePayload.resourceStatus = guardState;
    if (guardState.level < 1) {
      responsePayload.onlineCount = await readOnlineCount(c.env.DB);
    }
    if (mergedProgress !== null) responsePayload.progress = mergedProgress;
    if (validatedOps !== null) {
      responsePayload.progressProtocol = 2;
      responsePayload.ack = validatedOps.map((o) => o.id);
    }
    if (pullProgress && mergedProgress === null) {
      const progressRow = readResults[idx++]?.results?.[0];
      responsePayload.progress = formatProgressRow(progressRow);
    }
    if (checkVersion) {
      const versionRow = readResults[idx++]?.results?.[0];
      responsePayload.appVersion = versionRow ? { success: true, ...versionRow } : null;
    }
    c.header("Cache-Control", "no-store");
    return c.json(responsePayload);
  } catch (e) {
    console.error("[SyncAll Error]", e?.message || e);
    return c.json({ error: "\u540C\u6B65\u670D\u52A1\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
app.get("/api/resource-status", async (c) => {
  const state = await readResourceGuardState(c.env);
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=30");
  return c.json({ success: true, ...state });
});
app.get("/api/SystemConfig", async (c) => {
  const key = c.req.query("key");
  if (key !== "app_version") return c.json({ error: "\u65E0\u6548\u914D\u7F6E\u9879" }, 400);
  try {
    const data = await c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = ?").bind(key).first();
    c.header("Cache-Control", "public, max-age=300");
    return c.json({ success: true, ...data || {} });
  } catch (e) {
    console.error("[SystemConfig Error]", e?.message || e);
    return c.json({ error: "\u914D\u7F6E\u670D\u52A1\u6682\u4E0D\u53EF\u7528" }, 503);
  }
});
app.post("/api/batchRecord", async (c) => {
  let results;
  try {
    ({ results } = await c.req.json());
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const attemptStats = prepareAnonymousStats(c.env.DB, results, c.get("privacy").shareStats, c.get("privacy").statsEpoch);
    const batch = attemptStats.statements;
    if (batch.length) await c.env.DB.batch(batch);
    return c.json({ success: true, statsAck: attemptStats.ack });
  } catch (e) {
    console.error("[BatchRecord Error]", e?.message || e);
    return c.json({ error: "\u7EDF\u8BA1\u4E0A\u62A5\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
app.post("/api/register", async (c) => {
  let body2;
  try {
    body2 = await c.req.json();
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const { username, password, email, policyVersion, consent, transferConsent } = body2 || {};
    if (!validConsent({ policyVersion, consent, transferConsent })) return c.json({ error: "\u8BF7\u9605\u8BFB\u5E76\u540C\u610F\u5F53\u524D\u9690\u79C1\u653F\u7B56\u3001\u670D\u52A1\u6761\u6B3E\u53CA\u5355\u72EC\u7684\u5883\u5916\u5904\u7406\u8BF4\u660E" }, 400);
    const cleanUsername = String(username || "").trim();
    const cleanEmail = String(email || "").trim();
    const rawPassword = String(password || "");
    if (cleanUsername.length < 2 || cleanUsername.length > 32) {
      return c.json({ error: "\u7528\u6237\u540D\u957F\u5EA6\u9700\u5728 2 \u5230 32 \u4E2A\u5B57\u7B26\u4E4B\u95F4" }, 400);
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return c.json({ error: "\u5BC6\u7801\u957F\u5EA6\u9700\u5728 6 \u5230 128 \u4F4D\u4E4B\u95F4" }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return c.json({ error: "\u8BF7\u8F93\u5165\u6709\u6548\u7684\u7535\u5B50\u90AE\u7BB1" }, 400);
    }
    const matches = await c.env.DB.prepare("SELECT id, username, email, email_verified, code_expires_at FROM Users WHERE username = ? OR lower(email) = lower(?)").bind(cleanUsername, cleanEmail).all();
    if (matches.results.length > 1) return c.json({ error: "\u7528\u6237\u540D\u6216\u90AE\u7BB1\u5DF2\u88AB\u4F7F\u7528" }, 400);
    const exist = matches.results[0];
    if (exist) {
      if (exist.email_verified === 1 || exist.username !== cleanUsername || String(exist.email).toLowerCase() !== cleanEmail.toLowerCase()) return c.json({ error: "\u7528\u6237\u540D\u6216\u90AE\u7BB1\u5DF2\u88AB\u4F7F\u7528" }, 400);
      if (exist.code_expires_at && exist.code_expires_at - Date.now() > 14 * 60 * 1e3) {
        return c.json({ error: "\u9A8C\u8BC1\u7801\u53D1\u9001\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7 1 \u5206\u949F\u540E\u518D\u8BD5" }, 429);
      }
    }
    const code = generateCode();
    const expiresAt = Date.now() + 15 * 60 * 1e3;
    const passwordHash = await bcryptjs_default.hash(rawPassword, 10);
    if (exist) {
      const saved = await c.env.DB.batch([
        c.env.DB.prepare("UPDATE Users SET password_hash = ?, verification_code = ?, code_expires_at = ? WHERE id = ? AND email_verified=0").bind(passwordHash, code, expiresAt, exist.id),
        consentStatement(c.env.DB, cleanUsername, cleanEmail, code)
      ]);
      if (saved[0]?.meta?.changes !== 1) return c.json({ error: "\u8D26\u53F7\u72B6\u6001\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" }, 409);
    } else {
      await c.env.DB.batch([
        c.env.DB.prepare("INSERT INTO Users (username, password_hash, email, verification_code, code_expires_at, email_verified) VALUES (?, ?, ?, ?, ?, 0)").bind(cleanUsername, passwordHash, cleanEmail, code, expiresAt),
        consentStatement(c.env.DB, cleanUsername, cleanEmail, code)
      ]);
    }
    console.log("[Email] Registration verification requested");
    try {
      const result = await sendVerificationMail(c.env, {
        to: cleanEmail,
        subject: "\u3010J's \u901A\u884C\u8BC1\u3011\u6CE8\u518C\u9A8C\u8BC1\u7801",
        html: `
          <div style="font-family: sans-serif; padding: 20px;">
            <h2>\u60A8\u7684\u6CE8\u518C\u9A8C\u8BC1\u7801</h2>
            <p style="font-size: 24px; font-weight: bold; color: #2563eb;">${code}</p>
            <p>\u6709\u6548\u671F 15 \u5206\u949F\uFF0C\u8BF7\u5C3D\u5FEB\u9A8C\u8BC1\u3002</p>
          </div>
        `
      });
      if (result?.error || !result?.data?.id) {
        console.error("[Resend] Registration delivery failed");
        return c.json({ error: "\u90AE\u4EF6\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 500);
      }
      console.log("[Resend Success] \u90AE\u4EF6\u5DF2\u5165\u961F:", result.data.id);
    } catch (mailErr) {
      console.error("[Resend] Registration delivery exception");
      return c.json({ error: "\u65E0\u6CD5\u8FDE\u63A5\u90AE\u4EF6\u670D\u52A1\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 500);
    }
    return c.json({ success: true, message: "\u9A8C\u8BC1\u7801\u5DF2\u53D1\u9001" });
  } catch (e) {
    console.error("[Register System Error]", e.message);
    return c.json({ error: "\u6CE8\u518C\u7CFB\u7EDF\u5F02\u5E38" }, 500);
  }
});
app.post("/api/verify-email", async (c) => {
  let body2;
  try {
    body2 = await c.req.json();
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const { email, code } = body2 || {};
    if (typeof email !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) return c.json({ error: "\u8BF7\u8F93\u5165\u6709\u6548\u90AE\u7BB1\u548C\u516D\u4F4D\u9A8C\u8BC1\u7801" }, 400);
    const users = await c.env.DB.prepare("SELECT * FROM Users WHERE lower(email)=lower(?) AND email_verified=0 LIMIT 2").bind(email.trim()).all();
    const user = users.results.length === 1 ? users.results[0] : null;
    if (!user) return c.json({ error: "\u7528\u6237\u4E0D\u5B58\u5728" }, 404);
    if (user.verification_code !== code) return c.json({ error: "\u9A8C\u8BC1\u7801\u9519\u8BEF" }, 400);
    if (Date.now() > user.code_expires_at) return c.json({ error: "\u9A8C\u8BC1\u7801\u5DF2\u8FC7\u671F" }, 400);
    const agreed = await c.env.DB.prepare("SELECT policy_version FROM AccountConsents WHERE user_id=?").bind(user.id).first();
    if (agreed?.policy_version !== POLICY_VERSION) return c.json({ error: "\u8BF7\u8FD4\u56DE\u6CE8\u518C\u9875\u540C\u610F\u6700\u65B0\u534F\u8BAE\u5E76\u91CD\u65B0\u53D1\u9001\u9A8C\u8BC1\u7801" }, 400);
    const verified = await c.env.DB.prepare(
      "UPDATE Users SET email_verified = 1, verification_code = NULL, code_expires_at = NULL WHERE id = ? AND email_verified=0 AND verification_code=? AND code_expires_at>?"
    ).bind(user.id, code, Date.now()).run();
    if (verified.meta.changes !== 1) return c.json({ error: "\u9A8C\u8BC1\u7801\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u7533\u8BF7" }, 400);
    invalidateRegisteredCount(c.env.DB);
    return c.json({ success: true, message: "\u8D26\u53F7\u5DF2\u6FC0\u6D3B" });
  } catch (e) {
    console.error("[VerifyEmail Error]", e?.message || e);
    return c.json({ error: "\u9A8C\u8BC1\u670D\u52A1\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
app.post("/api/login", async (c) => {
  let body2;
  try {
    body2 = await c.req.json();
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const { username, password } = body2 || {};
    if (typeof password !== "string" || password.length > 128) {
      return c.json({ error: "\u7528\u6237\u540D\u3001\u90AE\u7BB1\u6216\u5BC6\u7801\u683C\u5F0F\u65E0\u6548" }, 400);
    }
    const isLegacy = /* @__PURE__ */ __name((user2) => user2.is_legacy == 1 || user2.salt && user2.salt.length > 5, "isLegacy");
    const user = await authenticateLoginIdentifier(c.env.DB, username, password, async (candidate, secret) => {
      const hash2 = candidate.password_hash || candidate.password;
      if (!hash2) return false;
      return isLegacy(candidate) ? verifyLegacyPassword(secret, candidate.salt, hash2) : bcryptjs_default.compare(secret, hash2);
    });
    if (!user) return c.json({ error: "\u7528\u6237\u540D\u3001\u90AE\u7BB1\u6216\u5BC6\u7801\u9519\u8BEF" }, 401);
    if (user.email_verified === 0) return c.json({ error: "\u8BF7\u5148\u5B8C\u6210\u90AE\u7BB1\u9A8C\u8BC1", needVerify: true }, 403);
    const guardState = await readResourceGuardState(c.env);
    if (isLegacy(user) && guardState.level < 1) {
      const newHash = await bcryptjs_default.hash(password, 10);
      await c.env.DB.prepare("UPDATE Users SET password_hash = ?, salt = NULL, is_legacy = 0 WHERE id = ?").bind(newHash, user.id).run();
    }
    const token = await sign2({
      id: user.id,
      username: user.username,
      token_version: Number(user.token_version || 0),
      exp: Math.floor(Date.now() / 1e3) + 60 * 60 * 24 * 30
    }, getJwtSecret(c.env), "HS256");
    const privacy = await readPrivacyStatus(c.env.DB, user.id);
    if (guardState.level >= 1 || !privacy.accepted || !privacy.cloudSync) {
      c.header("Cache-Control", "no-store");
      return c.json({ success: true, token, user: { id: user.id, username: user.username, email: user.email }, privacy, initialProgress: null, resourceStatus: guardState });
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const [, progressRes, versionRes] = await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?").bind(user.id, now, now),
      c.env.DB.prepare("SELECT * FROM UserProgress WHERE user_id = ?").bind(user.id),
      c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = 'app_version'")
    ]);
    const progress = progressRes?.results?.[0];
    const onlineCount = await readOnlineCount(c.env.DB);
    const versionRow = versionRes?.results?.[0];
    return c.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, email: user.email },
      privacy,
      initialProgress: formatProgressRow(progress),
      onlineCount,
      appVersion: versionRow ? { success: true, ...versionRow } : null,
      resourceStatus: guardState
    });
  } catch {
    return c.json({ error: "\u767B\u5F55\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5", code: "AUTH_BACKEND_UNAVAILABLE" }, 503);
  }
});
app.get("/api/user/comments", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    const user = c.get("user");
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Comments WHERE user_id = ? ORDER BY created_at DESC
    `).bind(user.id).all();
    return c.json(results.map((r) => ({
      id: r.id,
      questionId: r.question_id,
      content: r.content,
      likes: r.likes,
      createdAt: r.created_at
    })));
  } catch (e) {
    console.error("[UserComments Error]", e?.message || e);
    return c.json({ error: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u8BC4\u8BBA" }, 503);
  }
});
app.get("/api/user/explanations", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    const user = c.get("user");
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Explanations WHERE user_id = ? ORDER BY created_at DESC
    `).bind(user.id).all();
    return c.json(results.map((r) => ({
      id: r.id,
      questionId: r.question_id,
      content: r.content,
      votes: r.votes,
      createdAt: r.created_at
    })));
  } catch (e) {
    console.error("[UserExplanations Error]", e?.message || e);
    return c.json({ error: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u89E3\u6790" }, 503);
  }
});
app.get("/api/user/report-bundle", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    const user = c.get("user");
    const [progressRes, commentsRes, explanationsRes] = await c.env.DB.batch([
      c.env.DB.prepare("SELECT * FROM UserProgress WHERE user_id = ?").bind(user.id),
      c.env.DB.prepare("SELECT * FROM Comments WHERE user_id = ? ORDER BY created_at DESC").bind(user.id),
      c.env.DB.prepare("SELECT * FROM Explanations WHERE user_id = ? ORDER BY created_at DESC").bind(user.id)
    ]);
    const progressRow = progressRes?.results?.[0];
    return c.json({
      progress: formatProgressRow(progressRow),
      comments: (commentsRes?.results || []).map((r) => ({
        id: r.id,
        questionId: r.question_id,
        content: r.content,
        likes: r.likes,
        createdAt: r.created_at
      })),
      explanations: (explanationsRes?.results || []).map((r) => ({
        id: r.id,
        questionId: r.question_id,
        content: r.content,
        votes: r.votes,
        createdAt: r.created_at
      }))
    });
  } catch (e) {
    console.error("[ReportBundle Error]", e?.message || e);
    return c.json({ error: "\u4E2A\u4EBA\u62A5\u544A\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
var parseOptionStats = /* @__PURE__ */ __name((raw2) => {
  try {
    return raw2 ? JSON.parse(raw2) : {};
  } catch {
    return {};
  }
}, "parseOptionStats");
app.get("/api/getWrongQuestionRanking", async (c) => {
  try {
    const rawLimit = Number.parseInt(c.req.query("limit") || "20", 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 20;
    const subject = c.req.query("subject");
    const baseSql = "SELECT * FROM QuestionStats WHERE error_count > 0 AND question_id NOT LIKE 'CQL-XINGCE-2026-SPRING-%' AND question_id NOT LIKE 'PRV-%'";
    let querySql = baseSql;
    let params = [];
    if (subject === "maogai") {
      querySql += " AND question_id LIKE 'MG-%'";
    } else if (subject === "hgdmy-maogai") {
      querySql += " AND question_id LIKE 'HGD-MG-%'";
    } else if (subject === "english-culture") {
      querySql += " AND question_id LIKE 'ENG-CUL-%'";
    } else if (subject === "microfilm") {
      querySql += " AND question_id LIKE 'MICROFILM-%'";
    } else if (subject === "cultural-relics") {
      querySql += " AND question_id LIKE 'RELICS-%'";
    } else if (["hgdmy-sizheng", "hgdmy-mayuan", "hgdmy-jingang", "hgdmy-xigai", "hgdmy-xingce", "hgdmy-gongtongti"].includes(subject)) {
      querySql += " AND question_id LIKE ?";
      params.push("HGD-" + subject.slice(6).toUpperCase() + "-%");
    } else if (["cql-xingce-2026-spring", "cql-hanzi", "cql-career", "cql-sociology"].includes(subject)) {
      querySql += " AND question_id LIKE ?";
      params.push("CQL-" + subject.slice(4).toUpperCase() + "-%");
    } else if (typeof subject === "string" && subject.startsWith("community-")) {
      if (!await registeredCommunitySubject(subject)) return c.json({ success: true, ranking: [] });
      querySql += " AND question_id LIKE ?";
      params.push("COMM-" + subject.slice(10) + "-Q%");
    } else if (subject === "innovation") {
      querySql += " AND (question_id LIKE 'OLD-%' OR question_id GLOB 'L[0-9]*-*')";
    }
    if (isContributionTarget(subject)) {
      const filter = querySql.slice(baseSql.length).replace(/^ AND /, "");
      if (filter) {
        querySql = baseSql + " AND ((" + filter + ") OR question_id GLOB ?)";
        params.push("SUP-" + subject + "-*-Q[0-9]*");
      }
    }
    querySql += " ORDER BY error_count DESC LIMIT ?";
    params.push(limit);
    const { results } = await c.env.DB.prepare(querySql).bind(...params).all();
    c.header("Cache-Control", "public, max-age=300");
    return c.json({
      success: true,
      ranking: results.map((item, i) => ({
        rank: i + 1,
        questionId: item.question_id,
        questionTitle: item.question_title,
        category: item.category,
        errorCount: item.error_count,
        totalAttempts: item.total_attempts,
        errorRate: item.total_attempts > 0 ? Math.round(item.error_count / item.total_attempts * 100) : 0,
        optionStats: parseOptionStats(item.option_stats)
      }))
    });
  } catch (e) {
    console.error("[WrongRanking Error]", e?.message || e);
    return c.json({ success: false, error: "\u6392\u884C\u699C\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
app.post("/api/heartbeat", async (c) => {
  try {
    const user = c.get("user");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await c.env.DB.prepare("INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?").bind(user.id, now, now).run();
    return c.json({ ok: true });
  } catch (e) {
    console.error("[Heartbeat Error]", e?.message || e);
    return c.json({ error: "\u5FC3\u8DF3\u66F4\u65B0\u6682\u4E0D\u53EF\u7528" }, 503);
  }
});
app.get("/api/onlineCount", async (c) => {
  try {
    const count = await readOnlineCount(c.env.DB);
    c.header("Cache-Control", "no-store");
    return c.json({ count });
  } catch (e) {
    console.error("[OnlineCount Error]", e?.message || e);
    return c.json({ error: "\u5728\u7EBF\u4EBA\u6570\u6682\u4E0D\u53EF\u7528" }, 503);
  }
});
app.get("/api/userProgress", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    const user = c.get("user");
    const res = await c.env.DB.prepare("SELECT * FROM UserProgress WHERE user_id = ?").bind(user.id).first();
    if (!res) return c.json({ found: false });
    return c.json({
      found: true,
      progress: formatProgressRow(res)
    });
  } catch (e) {
    console.error("[UserProgress Error]", e?.message || e);
    return c.json({ error: "\u8FDB\u5EA6\u8BFB\u53D6\u6682\u4E0D\u53EF\u7528" }, 503);
  }
});
app.post("/api/secureSync", async (c) => {
  let d;
  try {
    d = await c.req.json();
  } catch {
    return c.json({ error: "\u65E0\u6548\u8BF7\u6C42" }, 400);
  }
  try {
    const user = c.get("user");
    const progress = await mergeUserProgress(c.env.DB, user.id, { legacy: d });
    c.header("Cache-Control", "no-store");
    return c.json({ success: true, progress });
  } catch (e) {
    console.error("[SecureSync Error]", e?.message || e);
    return c.json({ error: "\u8FDB\u5EA6\u540C\u6B65\u6682\u4E0D\u53EF\u7528" }, 500);
  }
});
app.post("/api/recoverOutageStats", async (c) => c.json({ success: true }));
registerSiteSyncRoutes(app);
registerLearningRoutes(app);
registerStudyTimeRoutes(app);
registerSiteMetricsRoutes(app);
var invalidateAuthState = /* @__PURE__ */ __name((uid) => authStateCache.delete(String(uid)), "invalidateAuthState");
registerPasswordResetRoutes(app, { invalidateRegisteredCount, invalidateAuthState });
registerAccountPrivacyRoutes(app, { bcrypt: bcryptjs_default, verifyLegacyPassword, invalidateRegisteredCount, invalidateAuthState });
registerCorrectionRoutes(app);
registerFeedbackRoutes(app);
registerBankContributionRoutes(app);
registerPrivateBankRoutes(app);
registerAnnouncementRoutes(app);
var index_default = {
  fetch(request, env2, ctx) {
    return app.fetch(request, env2, ctx);
  },
  async scheduled(controller, env2, ctx) {
    const jobs = [refreshResourceGuard(env2).catch(() => {
      console.warn("[Resource guard] Analytics refresh failed; retaining the last known protection state");
    })];
    if (env2.DB) jobs.push(env2.DB.prepare("DELETE FROM PrivateBankSessions WHERE expires_at < ?").bind((/* @__PURE__ */ new Date()).toISOString()).run().catch(() => {
      console.warn("[Private bank sessions] Expired session cleanup failed");
    }));
    const job = Promise.all(jobs);
    if (ctx?.waitUntil) ctx.waitUntil(job);
    else await job;
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
