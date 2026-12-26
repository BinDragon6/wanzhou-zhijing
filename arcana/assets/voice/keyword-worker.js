/*!
Arcana offline multilingual keyword spotting

kws.wasm and the Emscripten loader in keyword-worker.js come from
@sherpaw/kws 0.3.0, by Makito and contributors (Apache License 2.0).
https://github.com/moeru-ai/sherpaw
https://www.npmjs.com/package/@sherpaw/kws/v/0.3.0

Changes in this distribution: tools/voice-build.mjs extracts the generated
loader from the ESM build, supplies the worker location for import.meta.url
and appends a local, multi-stream keyword detection adapter. The WASM binary
and upstream model data have not been modified.

sherpa-onnx, copyright the sherpa-onnx authors (Apache License 2.0)
https://github.com/k2-fsa/sherpa-onnx

mandarin.bin: sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01,
FP32, chunk 16 and left context 64, original model by pkufool, packaged by
moeru-ai (Apache License 2.0). Binary SHA-256:
4eb04ad2acd24aee154a60e46e6ee2237c53a4f13798a2da32e5294afac88b43
https://huggingface.co/moeru-ai/sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01
https://modelscope.cn/models/pkufool/sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01

See Apache-2.0.txt for the full Apache License.
Upstream Sherpaw NOTICE follows.
sherpa-onnx
Copyright [yyyy] The sherpa-onnx authors

The following files originally came from sherpa-onnx:
- packages/asr/src/sherpa-onnx-asr.js
- packages/asr/src/sherpa-onnx-wasm-main-asr.js
- packages/asr/src/sherpa-onnx-wasm-main-asr.wasm

ONNX Runtime
https://github.com/microsoft/onnxruntime

MIT License

Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Emscripten
https://github.com/emscripten-core/emscripten

Emscripten is available under 2 licenses, the MIT license and the
University of Illinois/NCSA Open Source License.

Both are permissive open source licenses, with little if any
practical difference between them.

The reason for offering both is that (1) the MIT license is
well-known, while (2) the University of Illinois/NCSA Open Source
License allows Emscripten's code to be integrated upstream into
LLVM, which uses that license, should the opportunity arise.

The full text of both licenses follows.

==============================================================================

Copyright (c) 2010-2014 Emscripten authors, see AUTHORS file.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

==============================================================================

Copyright (c) 2010-2014 Emscripten authors, see AUTHORS file.
All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal with the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

    Redistributions of source code must retain the above copyright
    notice, this list of conditions and the following disclaimers.

    Redistributions in binary form must reproduce the above
    copyright notice, this list of conditions and the following disclaimers
    in the documentation and/or other materials provided with the
    distribution.

    Neither the names of Mozilla,
    nor the names of its contributors may be used to endorse
    or promote products derived from this Software without specific prior
    written permission. 

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE CONTRIBUTORS OR COPYRIGHT HOLDERS BE LIABLE FOR
ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS WITH THE SOFTWARE.

==============================================================================

This program uses portions of Node.js source code located in src/library_path.js,
in accordance with the terms of the MIT license. Node's license follows:

    """
        Copyright Joyent, Inc. and other Node contributors. All rights reserved.
        Permission is hereby granted, free of charge, to any person obtaining a copy
        of this software and associated documentation files (the "Software"), to
        deal in the Software without restriction, including without limitation the
        rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
        sell copies of the Software, and to permit persons to whom the Software is
        furnished to do so, subject to the following conditions:

        The above copyright notice and this permission notice shall be included in
        all copies or substantial portions of the Software.

        THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
        IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
        FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
        AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
        LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
        FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
        IN THE SOFTWARE.
    """

The musl libc project is bundled in this repo, and it has the MIT license, see
system/lib/libc/musl/COPYRIGHT

The third_party/ subdirectory contains code with other licenses. None of it is
used by default, but certain options use it (e.g., the optional closure compiler
flag will run closure compiler from third_party/).

english.bin contains the int8 encoder, decoder, joiner and tokens from
sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01, by pkufool and the
sherpa-onnx contributors (Apache License 2.0). The four files are concatenated
without changing their contents. SHA-256
ccac2191d3751346abd57fb90af3b6328688aca7f15f59b32898c95d8279a0ab
https://github.com/k2-fsa/sherpa-onnx/releases/tag/kws-models

kana.bin is the original hmmdefs_monof_mix16_gid.binhmm Japanese acoustic
model from the Julius project's recognition grammar kit. See Julius-MIT.txt.
https://github.com/julius-speech/grammar-kit
SHA-256 58952ccfe60f283c7efb1c22f9e012c7d297429700b7eeb4b60f7651a6e65940



                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

The MIT License (MIT)

Copyright (c) 1991-2015 Kawahara Lab., Kyoto University  
Copyright (c) 2005-2015 Julius project team, Lee Lab., Nagoya Institute of Technology

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
async function Module(moduleArg = {}) {
	var moduleRtn;
	var Module$1 = moduleArg;
	var ENVIRONMENT_IS_WEB = !!globalThis.window;
	var ENVIRONMENT_IS_WORKER = !!globalThis.WorkerGlobalScope;
	var ENVIRONMENT_IS_NODE = globalThis.process?.versions?.node && globalThis.process?.type != "renderer";
	if (ENVIRONMENT_IS_NODE) {
		const { createRequire } = await import(/* webpackIgnore: true */ /* @vite-ignore */ "node:module");
		var require = createRequire(self.location.href);
	}
	var thisProgram = "./this.program";
	var quit_ = (status, toThrow) => {
		throw toThrow;
	};
	var _scriptName = self.location.href;
	var scriptDirectory = "";
	function locateFile(path) {
		if (Module$1["locateFile"]) return Module$1["locateFile"](path, scriptDirectory);
		return scriptDirectory + path;
	}
	var readAsync, readBinary;
	if (ENVIRONMENT_IS_NODE) {
		var fs = require("fs");
		if (_scriptName.startsWith("file:")) scriptDirectory = require("path").dirname(require("url").fileURLToPath(_scriptName)) + "/";
		readBinary = (filename) => {
			filename = isFileURI(filename) ? new URL(filename) : filename;
			return fs.readFileSync(filename);
		};
		readAsync = async (filename, binary = true) => {
			filename = isFileURI(filename) ? new URL(filename) : filename;
			return fs.readFileSync(filename, binary ? void 0 : "utf8");
		};
		if (process.argv.length > 1) thisProgram = process.argv[1].replace(/\\/g, "/");
		process.argv.slice(2);
		quit_ = (status, toThrow) => {
			process.exitCode = status;
			throw toThrow;
		};
	} else if (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER) {
		try {
			scriptDirectory = new URL(".", _scriptName).href;
		} catch {}
		if (ENVIRONMENT_IS_WORKER) readBinary = (url) => {
			var xhr = new XMLHttpRequest();
			xhr.open("GET", url, false);
			xhr.responseType = "arraybuffer";
			xhr.send(null);
			return new Uint8Array(xhr.response);
		};
		readAsync = async (url) => {
			if (isFileURI(url)) return new Promise((resolve, reject) => {
				var xhr = new XMLHttpRequest();
				xhr.open("GET", url, true);
				xhr.responseType = "arraybuffer";
				xhr.onload = () => {
					if (xhr.status == 200 || xhr.status == 0 && xhr.response) {
						resolve(xhr.response);
						return;
					}
					reject(xhr.status);
				};
				xhr.onerror = reject;
				xhr.send(null);
			});
			var response = await fetch(url, { credentials: "same-origin" });
			if (response.ok) return response.arrayBuffer();
			throw new Error(response.status + " : " + response.url);
		};
	}
	var out = console.log.bind(console);
	var err = console.error.bind(console);
	var wasmBinary;
	var ABORT = false;
	var isFileURI = (filename) => filename.startsWith("file://");
	var readyPromiseResolve, readyPromiseReject, HEAP8, HEAPU8, HEAP16, HEAP32, HEAPU32, HEAPF64, HEAP64;
	var runtimeInitialized = false;
	function updateMemoryViews() {
		var b = wasmMemory.buffer;
		HEAP8 = new Int8Array(b);
		HEAP16 = new Int16Array(b);
		Module$1["HEAPU8"] = HEAPU8 = new Uint8Array(b);
		new Uint16Array(b);
		HEAP32 = new Int32Array(b);
		HEAPU32 = new Uint32Array(b);
		Module$1["HEAPF32"] = new Float32Array(b);
		HEAPF64 = new Float64Array(b);
		HEAP64 = new BigInt64Array(b);
		new BigUint64Array(b);
	}
	function preRun() {
		if (Module$1["preRun"]) {
			if (typeof Module$1["preRun"] == "function") Module$1["preRun"] = [Module$1["preRun"]];
			while (Module$1["preRun"].length) addOnPreRun(Module$1["preRun"].shift());
		}
		callRuntimeCallbacks(onPreRuns);
	}
	function initRuntime() {
		runtimeInitialized = true;
		if (!Module$1["noFSInit"] && !FS.initialized) FS.init();
		TTY.init();
		wasmExports["P"]();
		FS.ignorePermissions = false;
	}
	function postRun() {
		if (Module$1["postRun"]) {
			if (typeof Module$1["postRun"] == "function") Module$1["postRun"] = [Module$1["postRun"]];
			while (Module$1["postRun"].length) addOnPostRun(Module$1["postRun"].shift());
		}
		callRuntimeCallbacks(onPostRuns);
	}
	function abort(what) {
		Module$1["onAbort"]?.(what);
		what = "Aborted(" + what + ")";
		err(what);
		ABORT = true;
		what += ". Build with -sASSERTIONS for more info.";
		var e = new WebAssembly.RuntimeError(what);
		readyPromiseReject?.(e);
		throw e;
	}
	var wasmBinaryFile;
	function findWasmBinary() {
		if (Module$1["locateFile"]) return locateFile("kws.wasm");
		return new URL("./prebuilt/kws.wasm", self.location.href).href;
	}
	function getBinarySync(file) {
		if (file == wasmBinaryFile && wasmBinary) return new Uint8Array(wasmBinary);
		if (readBinary) return readBinary(file);
		throw "both async and sync fetching of the wasm failed";
	}
	async function getWasmBinary(binaryFile) {
		if (!wasmBinary) try {
			var response = await readAsync(binaryFile);
			return new Uint8Array(response);
		} catch {}
		return getBinarySync(binaryFile);
	}
	async function instantiateArrayBuffer(binaryFile, imports) {
		try {
			var binary = await getWasmBinary(binaryFile);
			return await WebAssembly.instantiate(binary, imports);
		} catch (reason) {
			err(`failed to asynchronously prepare wasm: ${reason}`);
			abort(reason);
		}
	}
	async function instantiateAsync(binary, binaryFile, imports) {
		if (!binary && !isFileURI(binaryFile) && !ENVIRONMENT_IS_NODE) try {
			var response = fetch(binaryFile, { credentials: "same-origin" });
			return await WebAssembly.instantiateStreaming(response, imports);
		} catch (reason) {
			err(`wasm streaming compile failed: ${reason}`);
			err("falling back to ArrayBuffer instantiation");
		}
		return instantiateArrayBuffer(binaryFile, imports);
	}
	function getWasmImports() {
		return { a: wasmImports };
	}
	async function createWasm() {
		function receiveInstance(instance, module) {
			wasmExports = instance.exports;
			assignWasmExports(wasmExports);
			updateMemoryViews();
			return wasmExports;
		}
		function receiveInstantiationResult(result) {
			return receiveInstance(result["instance"]);
		}
		var info = getWasmImports();
		if (Module$1["instantiateWasm"]) return new Promise((resolve, reject) => {
			Module$1["instantiateWasm"](info, (inst, mod) => {
				resolve(receiveInstance(inst, mod));
			});
		});
		wasmBinaryFile ??= findWasmBinary();
		return receiveInstantiationResult(await instantiateAsync(wasmBinary, wasmBinaryFile, info));
	}
	class ExitStatus {
		name = "ExitStatus";
		constructor(status) {
			this.message = `Program terminated with exit(${status})`;
			this.status = status;
		}
	}
	var callRuntimeCallbacks = (callbacks) => {
		while (callbacks.length > 0) callbacks.shift()(Module$1);
	};
	var onPostRuns = [];
	var addOnPostRun = (cb) => onPostRuns.push(cb);
	var onPreRuns = [];
	var addOnPreRun = (cb) => onPreRuns.push(cb);
	var noExitRuntime = true;
	class ExceptionInfo {
		constructor(excPtr) {
			this.excPtr = excPtr;
			this.ptr = excPtr - 24;
		}
		set_type(type) {
			HEAPU32[this.ptr + 4 >> 2] = type;
		}
		get_type() {
			return HEAPU32[this.ptr + 4 >> 2];
		}
		set_destructor(destructor) {
			HEAPU32[this.ptr + 8 >> 2] = destructor;
		}
		get_destructor() {
			return HEAPU32[this.ptr + 8 >> 2];
		}
		set_caught(caught) {
			caught = caught ? 1 : 0;
			HEAP8[this.ptr + 12] = caught;
		}
		get_caught() {
			return HEAP8[this.ptr + 12] != 0;
		}
		set_rethrown(rethrown) {
			rethrown = rethrown ? 1 : 0;
			HEAP8[this.ptr + 13] = rethrown;
		}
		get_rethrown() {
			return HEAP8[this.ptr + 13] != 0;
		}
		init(type, destructor) {
			this.set_adjusted_ptr(0);
			this.set_type(type);
			this.set_destructor(destructor);
		}
		set_adjusted_ptr(adjustedPtr) {
			HEAPU32[this.ptr + 16 >> 2] = adjustedPtr;
		}
		get_adjusted_ptr() {
			return HEAPU32[this.ptr + 16 >> 2];
		}
	}
	var exceptionLast = 0;
	var uncaughtExceptionCount = 0;
	var ___cxa_throw = (ptr, type, destructor) => {
		new ExceptionInfo(ptr).init(type, destructor);
		exceptionLast = ptr;
		uncaughtExceptionCount++;
		throw exceptionLast;
	};
	var syscallGetVarargI = () => {
		var ret = HEAP32[+SYSCALLS.varargs >> 2];
		SYSCALLS.varargs += 4;
		return ret;
	};
	var syscallGetVarargP = syscallGetVarargI;
	var PATH = {
		isAbs: (path) => path.charAt(0) === "/",
		splitPath: (filename) => {
			return /^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/.exec(filename).slice(1);
		},
		normalizeArray: (parts, allowAboveRoot) => {
			var up = 0;
			for (var i = parts.length - 1; i >= 0; i--) {
				var last = parts[i];
				if (last === ".") parts.splice(i, 1);
				else if (last === "..") {
					parts.splice(i, 1);
					up++;
				} else if (up) {
					parts.splice(i, 1);
					up--;
				}
			}
			if (allowAboveRoot) for (; up; up--) parts.unshift("..");
			return parts;
		},
		normalize: (path) => {
			var isAbsolute = PATH.isAbs(path), trailingSlash = path.slice(-1) === "/";
			path = PATH.normalizeArray(path.split("/").filter((p) => !!p), !isAbsolute).join("/");
			if (!path && !isAbsolute) path = ".";
			if (path && trailingSlash) path += "/";
			return (isAbsolute ? "/" : "") + path;
		},
		dirname: (path) => {
			var result = PATH.splitPath(path), root = result[0], dir = result[1];
			if (!root && !dir) return ".";
			if (dir) dir = dir.slice(0, -1);
			return root + dir;
		},
		basename: (path) => path && path.match(/([^\/]+|\/)\/*$/)[1],
		join: (...paths) => PATH.normalize(paths.join("/")),
		join2: (l, r) => PATH.normalize(l + "/" + r)
	};
	var initRandomFill = () => {
		if (ENVIRONMENT_IS_NODE) {
			var nodeCrypto = require("crypto");
			return (view) => nodeCrypto.randomFillSync(view);
		}
		return (view) => crypto.getRandomValues(view);
	};
	var randomFill = (view) => {
		(randomFill = initRandomFill())(view);
	};
	var PATH_FS = {
		resolve: (...args) => {
			var resolvedPath = "", resolvedAbsolute = false;
			for (var i = args.length - 1; i >= -1 && !resolvedAbsolute; i--) {
				var path = i >= 0 ? args[i] : FS.cwd();
				if (typeof path != "string") throw new TypeError("Arguments to path.resolve must be strings");
				else if (!path) return "";
				resolvedPath = path + "/" + resolvedPath;
				resolvedAbsolute = PATH.isAbs(path);
			}
			resolvedPath = PATH.normalizeArray(resolvedPath.split("/").filter((p) => !!p), !resolvedAbsolute).join("/");
			return (resolvedAbsolute ? "/" : "") + resolvedPath || ".";
		},
		relative: (from, to) => {
			from = PATH_FS.resolve(from).slice(1);
			to = PATH_FS.resolve(to).slice(1);
			function trim(arr) {
				var start = 0;
				for (; start < arr.length; start++) if (arr[start] !== "") break;
				var end = arr.length - 1;
				for (; end >= 0; end--) if (arr[end] !== "") break;
				if (start > end) return [];
				return arr.slice(start, end - start + 1);
			}
			var fromParts = trim(from.split("/"));
			var toParts = trim(to.split("/"));
			var length = Math.min(fromParts.length, toParts.length);
			var samePartsLength = length;
			for (var i = 0; i < length; i++) if (fromParts[i] !== toParts[i]) {
				samePartsLength = i;
				break;
			}
			var outputParts = [];
			for (var i = samePartsLength; i < fromParts.length; i++) outputParts.push("..");
			outputParts = outputParts.concat(toParts.slice(samePartsLength));
			return outputParts.join("/");
		}
	};
	var UTF8Decoder = globalThis.TextDecoder && new TextDecoder();
	var findStringEnd = (heapOrArray, idx, maxBytesToRead, ignoreNul) => {
		var maxIdx = idx + maxBytesToRead;
		if (ignoreNul) return maxIdx;
		while (heapOrArray[idx] && !(idx >= maxIdx)) ++idx;
		return idx;
	};
	var UTF8ArrayToString = (heapOrArray, idx = 0, maxBytesToRead, ignoreNul) => {
		var endPtr = findStringEnd(heapOrArray, idx, maxBytesToRead, ignoreNul);
		if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
		var str = "";
		while (idx < endPtr) {
			var u0 = heapOrArray[idx++];
			if (!(u0 & 128)) {
				str += String.fromCharCode(u0);
				continue;
			}
			var u1 = heapOrArray[idx++] & 63;
			if ((u0 & 224) == 192) {
				str += String.fromCharCode((u0 & 31) << 6 | u1);
				continue;
			}
			var u2 = heapOrArray[idx++] & 63;
			if ((u0 & 240) == 224) u0 = (u0 & 15) << 12 | u1 << 6 | u2;
			else u0 = (u0 & 7) << 18 | u1 << 12 | u2 << 6 | heapOrArray[idx++] & 63;
			if (u0 < 65536) str += String.fromCharCode(u0);
			else {
				var ch = u0 - 65536;
				str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
			}
		}
		return str;
	};
	var FS_stdin_getChar_buffer = [];
	var lengthBytesUTF8 = (str) => {
		var len = 0;
		for (var i = 0; i < str.length; ++i) {
			var c = str.charCodeAt(i);
			if (c <= 127) len++;
			else if (c <= 2047) len += 2;
			else if (c >= 55296 && c <= 57343) {
				len += 4;
				++i;
			} else len += 3;
		}
		return len;
	};
	var stringToUTF8Array = (str, heap, outIdx, maxBytesToWrite) => {
		if (!(maxBytesToWrite > 0)) return 0;
		var startIdx = outIdx;
		var endIdx = outIdx + maxBytesToWrite - 1;
		for (var i = 0; i < str.length; ++i) {
			var u = str.codePointAt(i);
			if (u <= 127) {
				if (outIdx >= endIdx) break;
				heap[outIdx++] = u;
			} else if (u <= 2047) {
				if (outIdx + 1 >= endIdx) break;
				heap[outIdx++] = 192 | u >> 6;
				heap[outIdx++] = 128 | u & 63;
			} else if (u <= 65535) {
				if (outIdx + 2 >= endIdx) break;
				heap[outIdx++] = 224 | u >> 12;
				heap[outIdx++] = 128 | u >> 6 & 63;
				heap[outIdx++] = 128 | u & 63;
			} else {
				if (outIdx + 3 >= endIdx) break;
				heap[outIdx++] = 240 | u >> 18;
				heap[outIdx++] = 128 | u >> 12 & 63;
				heap[outIdx++] = 128 | u >> 6 & 63;
				heap[outIdx++] = 128 | u & 63;
				i++;
			}
		}
		heap[outIdx] = 0;
		return outIdx - startIdx;
	};
	var intArrayFromString = (stringy, dontAddNull, length) => {
		var len = length > 0 ? length : lengthBytesUTF8(stringy) + 1;
		var u8array = new Array(len);
		var numBytesWritten = stringToUTF8Array(stringy, u8array, 0, u8array.length);
		if (dontAddNull) u8array.length = numBytesWritten;
		return u8array;
	};
	var FS_stdin_getChar = () => {
		if (!FS_stdin_getChar_buffer.length) {
			var result = null;
			if (ENVIRONMENT_IS_NODE) {
				var BUFSIZE = 256;
				var buf = Buffer.alloc(BUFSIZE);
				var bytesRead = 0;
				var fd = process.stdin.fd;
				try {
					bytesRead = fs.readSync(fd, buf, 0, BUFSIZE);
				} catch (e) {
					if (e.toString().includes("EOF")) bytesRead = 0;
					else throw e;
				}
				if (bytesRead > 0) result = buf.slice(0, bytesRead).toString("utf-8");
			} else if (globalThis.window?.prompt) {
				result = window.prompt("Input: ");
				if (result !== null) result += "\n";
			}
			if (!result) return null;
			FS_stdin_getChar_buffer = intArrayFromString(result, true);
		}
		return FS_stdin_getChar_buffer.shift();
	};
	var TTY = {
		ttys: [],
		init() {},
		shutdown() {},
		register(dev, ops) {
			TTY.ttys[dev] = {
				input: [],
				output: [],
				ops
			};
			FS.registerDevice(dev, TTY.stream_ops);
		},
		stream_ops: {
			open(stream) {
				var tty = TTY.ttys[stream.node.rdev];
				if (!tty) throw new FS.ErrnoError(43);
				stream.tty = tty;
				stream.seekable = false;
			},
			close(stream) {
				stream.tty.ops.fsync(stream.tty);
			},
			fsync(stream) {
				stream.tty.ops.fsync(stream.tty);
			},
			read(stream, buffer, offset, length, pos) {
				if (!stream.tty || !stream.tty.ops.get_char) throw new FS.ErrnoError(60);
				var bytesRead = 0;
				for (var i = 0; i < length; i++) {
					var result;
					try {
						result = stream.tty.ops.get_char(stream.tty);
					} catch (e) {
						throw new FS.ErrnoError(29);
					}
					if (result === void 0 && bytesRead === 0) throw new FS.ErrnoError(6);
					if (result === null || result === void 0) break;
					bytesRead++;
					buffer[offset + i] = result;
				}
				if (bytesRead) stream.node.atime = Date.now();
				return bytesRead;
			},
			write(stream, buffer, offset, length, pos) {
				if (!stream.tty || !stream.tty.ops.put_char) throw new FS.ErrnoError(60);
				try {
					for (var i = 0; i < length; i++) stream.tty.ops.put_char(stream.tty, buffer[offset + i]);
				} catch (e) {
					throw new FS.ErrnoError(29);
				}
				if (length) stream.node.mtime = stream.node.ctime = Date.now();
				return i;
			}
		},
		default_tty_ops: {
			get_char(tty) {
				return FS_stdin_getChar();
			},
			put_char(tty, val) {
				if (val === null || val === 10) {
					out(UTF8ArrayToString(tty.output));
					tty.output = [];
				} else if (val != 0) tty.output.push(val);
			},
			fsync(tty) {
				if (tty.output?.length > 0) {
					out(UTF8ArrayToString(tty.output));
					tty.output = [];
				}
			},
			ioctl_tcgets(tty) {
				return {
					c_iflag: 25856,
					c_oflag: 5,
					c_cflag: 191,
					c_lflag: 35387,
					c_cc: [
						3,
						28,
						127,
						21,
						4,
						0,
						1,
						0,
						17,
						19,
						26,
						0,
						18,
						15,
						23,
						22,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0,
						0
					]
				};
			},
			ioctl_tcsets(tty, optional_actions, data) {
				return 0;
			},
			ioctl_tiocgwinsz(tty) {
				return [24, 80];
			}
		},
		default_tty1_ops: {
			put_char(tty, val) {
				if (val === null || val === 10) {
					err(UTF8ArrayToString(tty.output));
					tty.output = [];
				} else if (val != 0) tty.output.push(val);
			},
			fsync(tty) {
				if (tty.output?.length > 0) {
					err(UTF8ArrayToString(tty.output));
					tty.output = [];
				}
			}
		}
	};
	var zeroMemory = (ptr, size) => HEAPU8.fill(0, ptr, ptr + size);
	var alignMemory = (size, alignment) => Math.ceil(size / alignment) * alignment;
	var mmapAlloc = (size) => {
		size = alignMemory(size, 65536);
		var ptr = _emscripten_builtin_memalign(65536, size);
		if (ptr) zeroMemory(ptr, size);
		return ptr;
	};
	var MEMFS = {
		ops_table: null,
		mount(mount) {
			return MEMFS.createNode(null, "/", 16895, 0);
		},
		createNode(parent, name, mode, dev) {
			if (FS.isBlkdev(mode) || FS.isFIFO(mode)) throw new FS.ErrnoError(63);
			MEMFS.ops_table ||= {
				dir: {
					node: {
						getattr: MEMFS.node_ops.getattr,
						setattr: MEMFS.node_ops.setattr,
						lookup: MEMFS.node_ops.lookup,
						mknod: MEMFS.node_ops.mknod,
						rename: MEMFS.node_ops.rename,
						unlink: MEMFS.node_ops.unlink,
						rmdir: MEMFS.node_ops.rmdir,
						readdir: MEMFS.node_ops.readdir,
						symlink: MEMFS.node_ops.symlink
					},
					stream: { llseek: MEMFS.stream_ops.llseek }
				},
				file: {
					node: {
						getattr: MEMFS.node_ops.getattr,
						setattr: MEMFS.node_ops.setattr
					},
					stream: {
						llseek: MEMFS.stream_ops.llseek,
						read: MEMFS.stream_ops.read,
						write: MEMFS.stream_ops.write,
						mmap: MEMFS.stream_ops.mmap,
						msync: MEMFS.stream_ops.msync
					}
				},
				link: {
					node: {
						getattr: MEMFS.node_ops.getattr,
						setattr: MEMFS.node_ops.setattr,
						readlink: MEMFS.node_ops.readlink
					},
					stream: {}
				},
				chrdev: {
					node: {
						getattr: MEMFS.node_ops.getattr,
						setattr: MEMFS.node_ops.setattr
					},
					stream: FS.chrdev_stream_ops
				}
			};
			var node = FS.createNode(parent, name, mode, dev);
			if (FS.isDir(node.mode)) {
				node.node_ops = MEMFS.ops_table.dir.node;
				node.stream_ops = MEMFS.ops_table.dir.stream;
				node.contents = {};
			} else if (FS.isFile(node.mode)) {
				node.node_ops = MEMFS.ops_table.file.node;
				node.stream_ops = MEMFS.ops_table.file.stream;
				node.usedBytes = 0;
				node.contents = null;
			} else if (FS.isLink(node.mode)) {
				node.node_ops = MEMFS.ops_table.link.node;
				node.stream_ops = MEMFS.ops_table.link.stream;
			} else if (FS.isChrdev(node.mode)) {
				node.node_ops = MEMFS.ops_table.chrdev.node;
				node.stream_ops = MEMFS.ops_table.chrdev.stream;
			}
			node.atime = node.mtime = node.ctime = Date.now();
			if (parent) {
				parent.contents[name] = node;
				parent.atime = parent.mtime = parent.ctime = node.atime;
			}
			return node;
		},
		getFileDataAsTypedArray(node) {
			if (!node.contents) return new Uint8Array(0);
			if (node.contents.subarray) return node.contents.subarray(0, node.usedBytes);
			return new Uint8Array(node.contents);
		},
		expandFileStorage(node, newCapacity) {
			var prevCapacity = node.contents ? node.contents.length : 0;
			if (prevCapacity >= newCapacity) return;
			newCapacity = Math.max(newCapacity, prevCapacity * (prevCapacity < 1024 * 1024 ? 2 : 1.125) >>> 0);
			if (prevCapacity != 0) newCapacity = Math.max(newCapacity, 256);
			var oldContents = node.contents;
			node.contents = new Uint8Array(newCapacity);
			if (node.usedBytes > 0) node.contents.set(oldContents.subarray(0, node.usedBytes), 0);
		},
		resizeFileStorage(node, newSize) {
			if (node.usedBytes == newSize) return;
			if (newSize == 0) {
				node.contents = null;
				node.usedBytes = 0;
			} else {
				var oldContents = node.contents;
				node.contents = new Uint8Array(newSize);
				if (oldContents) node.contents.set(oldContents.subarray(0, Math.min(newSize, node.usedBytes)));
				node.usedBytes = newSize;
			}
		},
		node_ops: {
			getattr(node) {
				var attr = {};
				attr.dev = FS.isChrdev(node.mode) ? node.id : 1;
				attr.ino = node.id;
				attr.mode = node.mode;
				attr.nlink = 1;
				attr.uid = 0;
				attr.gid = 0;
				attr.rdev = node.rdev;
				if (FS.isDir(node.mode)) attr.size = 4096;
				else if (FS.isFile(node.mode)) attr.size = node.usedBytes;
				else if (FS.isLink(node.mode)) attr.size = node.link.length;
				else attr.size = 0;
				attr.atime = new Date(node.atime);
				attr.mtime = new Date(node.mtime);
				attr.ctime = new Date(node.ctime);
				attr.blksize = 4096;
				attr.blocks = Math.ceil(attr.size / attr.blksize);
				return attr;
			},
			setattr(node, attr) {
				for (const key of [
					"mode",
					"atime",
					"mtime",
					"ctime"
				]) if (attr[key] != null) node[key] = attr[key];
				if (attr.size !== void 0) MEMFS.resizeFileStorage(node, attr.size);
			},
			lookup(parent, name) {
				if (!MEMFS.doesNotExistError) {
					MEMFS.doesNotExistError = new FS.ErrnoError(44);
					MEMFS.doesNotExistError.stack = "<generic error, no stack>";
				}
				throw MEMFS.doesNotExistError;
			},
			mknod(parent, name, mode, dev) {
				return MEMFS.createNode(parent, name, mode, dev);
			},
			rename(old_node, new_dir, new_name) {
				var new_node;
				try {
					new_node = FS.lookupNode(new_dir, new_name);
				} catch (e) {}
				if (new_node) {
					if (FS.isDir(old_node.mode)) for (var i in new_node.contents) throw new FS.ErrnoError(55);
					FS.hashRemoveNode(new_node);
				}
				delete old_node.parent.contents[old_node.name];
				new_dir.contents[new_name] = old_node;
				old_node.name = new_name;
				new_dir.ctime = new_dir.mtime = old_node.parent.ctime = old_node.parent.mtime = Date.now();
			},
			unlink(parent, name) {
				delete parent.contents[name];
				parent.ctime = parent.mtime = Date.now();
			},
			rmdir(parent, name) {
				for (var i in FS.lookupNode(parent, name).contents) throw new FS.ErrnoError(55);
				delete parent.contents[name];
				parent.ctime = parent.mtime = Date.now();
			},
			readdir(node) {
				return [
					".",
					"..",
					...Object.keys(node.contents)
				];
			},
			symlink(parent, newname, oldpath) {
				var node = MEMFS.createNode(parent, newname, 41471, 0);
				node.link = oldpath;
				return node;
			},
			readlink(node) {
				if (!FS.isLink(node.mode)) throw new FS.ErrnoError(28);
				return node.link;
			}
		},
		stream_ops: {
			read(stream, buffer, offset, length, position) {
				var contents = stream.node.contents;
				if (position >= stream.node.usedBytes) return 0;
				var size = Math.min(stream.node.usedBytes - position, length);
				if (size > 8 && contents.subarray) buffer.set(contents.subarray(position, position + size), offset);
				else for (var i = 0; i < size; i++) buffer[offset + i] = contents[position + i];
				return size;
			},
			write(stream, buffer, offset, length, position, canOwn) {
				if (buffer.buffer === HEAP8.buffer) canOwn = false;
				if (!length) return 0;
				var node = stream.node;
				node.mtime = node.ctime = Date.now();
				if (buffer.subarray && (!node.contents || node.contents.subarray)) {
					if (canOwn) {
						node.contents = buffer.subarray(offset, offset + length);
						node.usedBytes = length;
						return length;
					} else if (node.usedBytes === 0 && position === 0) {
						node.contents = buffer.slice(offset, offset + length);
						node.usedBytes = length;
						return length;
					} else if (position + length <= node.usedBytes) {
						node.contents.set(buffer.subarray(offset, offset + length), position);
						return length;
					}
				}
				MEMFS.expandFileStorage(node, position + length);
				if (node.contents.subarray && buffer.subarray) node.contents.set(buffer.subarray(offset, offset + length), position);
				else for (var i = 0; i < length; i++) node.contents[position + i] = buffer[offset + i];
				node.usedBytes = Math.max(node.usedBytes, position + length);
				return length;
			},
			llseek(stream, offset, whence) {
				var position = offset;
				if (whence === 1) position += stream.position;
				else if (whence === 2) {
					if (FS.isFile(stream.node.mode)) position += stream.node.usedBytes;
				}
				if (position < 0) throw new FS.ErrnoError(28);
				return position;
			},
			mmap(stream, length, position, prot, flags) {
				if (!FS.isFile(stream.node.mode)) throw new FS.ErrnoError(43);
				var ptr;
				var allocated;
				var contents = stream.node.contents;
				if (!(flags & 2) && contents && contents.buffer === HEAP8.buffer) {
					allocated = false;
					ptr = contents.byteOffset;
				} else {
					allocated = true;
					ptr = mmapAlloc(length);
					if (!ptr) throw new FS.ErrnoError(48);
					if (contents) {
						if (position > 0 || position + length < contents.length) if (contents.subarray) contents = contents.subarray(position, position + length);
						else contents = Array.prototype.slice.call(contents, position, position + length);
						HEAP8.set(contents, ptr);
					}
				}
				return {
					ptr,
					allocated
				};
			},
			msync(stream, buffer, offset, length, mmapFlags) {
				MEMFS.stream_ops.write(stream, buffer, 0, length, offset, false);
				return 0;
			}
		}
	};
	var FS_modeStringToFlags = (str) => {
		var flags = {
			r: 0,
			"r+": 2,
			w: 577,
			"w+": 578,
			a: 1089,
			"a+": 1090
		}[str];
		if (typeof flags == "undefined") throw new Error(`Unknown file open mode: ${str}`);
		return flags;
	};
	var FS_getMode = (canRead, canWrite) => {
		var mode = 0;
		if (canRead) mode |= 365;
		if (canWrite) mode |= 146;
		return mode;
	};
	var asyncLoad = async (url) => {
		var arrayBuffer = await readAsync(url);
		return new Uint8Array(arrayBuffer);
	};
	var FS_createDataFile = (...args) => FS.createDataFile(...args);
	var getUniqueRunDependency = (id) => id;
	var runDependencies = 0;
	var dependenciesFulfilled = null;
	var removeRunDependency = (id) => {
		runDependencies--;
		Module$1["monitorRunDependencies"]?.(runDependencies);
		if (runDependencies == 0) {
			if (dependenciesFulfilled) {
				var callback = dependenciesFulfilled;
				dependenciesFulfilled = null;
				callback();
			}
		}
	};
	var addRunDependency = (id) => {
		runDependencies++;
		Module$1["monitorRunDependencies"]?.(runDependencies);
	};
	var preloadPlugins = [];
	var FS_handledByPreloadPlugin = async (byteArray, fullname) => {
		if (typeof Browser != "undefined") Browser.init();
		for (var plugin of preloadPlugins) if (plugin["canHandle"](fullname)) return plugin["handle"](byteArray, fullname);
		return byteArray;
	};
	var FS_preloadFile = async (parent, name, url, canRead, canWrite, dontCreateFile, canOwn, preFinish) => {
		var fullname = name ? PATH_FS.resolve(PATH.join2(parent, name)) : parent;
		var dep = getUniqueRunDependency(`cp ${fullname}`);
		addRunDependency(dep);
		try {
			var byteArray = url;
			if (typeof url == "string") byteArray = await asyncLoad(url);
			byteArray = await FS_handledByPreloadPlugin(byteArray, fullname);
			preFinish?.();
			if (!dontCreateFile) FS_createDataFile(parent, name, byteArray, canRead, canWrite, canOwn);
		} finally {
			removeRunDependency(dep);
		}
	};
	var FS_createPreloadedFile = (parent, name, url, canRead, canWrite, onload, onerror, dontCreateFile, canOwn, preFinish) => {
		FS_preloadFile(parent, name, url, canRead, canWrite, dontCreateFile, canOwn, preFinish).then(onload).catch(onerror);
	};
	var FS = {
		root: null,
		mounts: [],
		devices: {},
		streams: [],
		nextInode: 1,
		nameTable: null,
		currentPath: "/",
		initialized: false,
		ignorePermissions: true,
		filesystems: null,
		syncFSRequests: 0,
		readFiles: {},
		ErrnoError: class {
			name = "ErrnoError";
			constructor(errno) {
				this.errno = errno;
			}
		},
		FSStream: class {
			shared = {};
			get object() {
				return this.node;
			}
			set object(val) {
				this.node = val;
			}
			get isRead() {
				return (this.flags & 2097155) !== 1;
			}
			get isWrite() {
				return (this.flags & 2097155) !== 0;
			}
			get isAppend() {
				return this.flags & 1024;
			}
			get flags() {
				return this.shared.flags;
			}
			set flags(val) {
				this.shared.flags = val;
			}
			get position() {
				return this.shared.position;
			}
			set position(val) {
				this.shared.position = val;
			}
		},
		FSNode: class {
			node_ops = {};
			stream_ops = {};
			readMode = 365;
			writeMode = 146;
			mounted = null;
			constructor(parent, name, mode, rdev) {
				if (!parent) parent = this;
				this.parent = parent;
				this.mount = parent.mount;
				this.id = FS.nextInode++;
				this.name = name;
				this.mode = mode;
				this.rdev = rdev;
				this.atime = this.mtime = this.ctime = Date.now();
			}
			get read() {
				return (this.mode & this.readMode) === this.readMode;
			}
			set read(val) {
				val ? this.mode |= this.readMode : this.mode &= ~this.readMode;
			}
			get write() {
				return (this.mode & this.writeMode) === this.writeMode;
			}
			set write(val) {
				val ? this.mode |= this.writeMode : this.mode &= ~this.writeMode;
			}
			get isFolder() {
				return FS.isDir(this.mode);
			}
			get isDevice() {
				return FS.isChrdev(this.mode);
			}
		},
		lookupPath(path, opts = {}) {
			if (!path) throw new FS.ErrnoError(44);
			opts.follow_mount ??= true;
			if (!PATH.isAbs(path)) path = FS.cwd() + "/" + path;
			linkloop: for (var nlinks = 0; nlinks < 40; nlinks++) {
				var parts = path.split("/").filter((p) => !!p);
				var current = FS.root;
				var current_path = "/";
				for (var i = 0; i < parts.length; i++) {
					var islast = i === parts.length - 1;
					if (islast && opts.parent) break;
					if (parts[i] === ".") continue;
					if (parts[i] === "..") {
						current_path = PATH.dirname(current_path);
						if (FS.isRoot(current)) {
							path = current_path + "/" + parts.slice(i + 1).join("/");
							nlinks--;
							continue linkloop;
						} else current = current.parent;
						continue;
					}
					current_path = PATH.join2(current_path, parts[i]);
					try {
						current = FS.lookupNode(current, parts[i]);
					} catch (e) {
						if (e?.errno === 44 && islast && opts.noent_okay) return { path: current_path };
						throw e;
					}
					if (FS.isMountpoint(current) && (!islast || opts.follow_mount)) current = current.mounted.root;
					if (FS.isLink(current.mode) && (!islast || opts.follow)) {
						if (!current.node_ops.readlink) throw new FS.ErrnoError(52);
						var link = current.node_ops.readlink(current);
						if (!PATH.isAbs(link)) link = PATH.dirname(current_path) + "/" + link;
						path = link + "/" + parts.slice(i + 1).join("/");
						continue linkloop;
					}
				}
				return {
					path: current_path,
					node: current
				};
			}
			throw new FS.ErrnoError(32);
		},
		getPath(node) {
			var path;
			while (true) {
				if (FS.isRoot(node)) {
					var mount = node.mount.mountpoint;
					if (!path) return mount;
					return mount[mount.length - 1] !== "/" ? `${mount}/${path}` : mount + path;
				}
				path = path ? `${node.name}/${path}` : node.name;
				node = node.parent;
			}
		},
		hashName(parentid, name) {
			var hash = 0;
			for (var i = 0; i < name.length; i++) hash = (hash << 5) - hash + name.charCodeAt(i) | 0;
			return (parentid + hash >>> 0) % FS.nameTable.length;
		},
		hashAddNode(node) {
			var hash = FS.hashName(node.parent.id, node.name);
			node.name_next = FS.nameTable[hash];
			FS.nameTable[hash] = node;
		},
		hashRemoveNode(node) {
			var hash = FS.hashName(node.parent.id, node.name);
			if (FS.nameTable[hash] === node) FS.nameTable[hash] = node.name_next;
			else {
				var current = FS.nameTable[hash];
				while (current) {
					if (current.name_next === node) {
						current.name_next = node.name_next;
						break;
					}
					current = current.name_next;
				}
			}
		},
		lookupNode(parent, name) {
			var errCode = FS.mayLookup(parent);
			if (errCode) throw new FS.ErrnoError(errCode);
			var hash = FS.hashName(parent.id, name);
			for (var node = FS.nameTable[hash]; node; node = node.name_next) {
				var nodeName = node.name;
				if (node.parent.id === parent.id && nodeName === name) return node;
			}
			return FS.lookup(parent, name);
		},
		createNode(parent, name, mode, rdev) {
			var node = new FS.FSNode(parent, name, mode, rdev);
			FS.hashAddNode(node);
			return node;
		},
		destroyNode(node) {
			FS.hashRemoveNode(node);
		},
		isRoot(node) {
			return node === node.parent;
		},
		isMountpoint(node) {
			return !!node.mounted;
		},
		isFile(mode) {
			return (mode & 61440) === 32768;
		},
		isDir(mode) {
			return (mode & 61440) === 16384;
		},
		isLink(mode) {
			return (mode & 61440) === 40960;
		},
		isChrdev(mode) {
			return (mode & 61440) === 8192;
		},
		isBlkdev(mode) {
			return (mode & 61440) === 24576;
		},
		isFIFO(mode) {
			return (mode & 61440) === 4096;
		},
		isSocket(mode) {
			return (mode & 49152) === 49152;
		},
		flagsToPermissionString(flag) {
			var perms = [
				"r",
				"w",
				"rw"
			][flag & 3];
			if (flag & 512) perms += "w";
			return perms;
		},
		nodePermissions(node, perms) {
			if (FS.ignorePermissions) return 0;
			if (perms.includes("r") && !(node.mode & 292)) return 2;
			else if (perms.includes("w") && !(node.mode & 146)) return 2;
			else if (perms.includes("x") && !(node.mode & 73)) return 2;
			return 0;
		},
		mayLookup(dir) {
			if (!FS.isDir(dir.mode)) return 54;
			var errCode = FS.nodePermissions(dir, "x");
			if (errCode) return errCode;
			if (!dir.node_ops.lookup) return 2;
			return 0;
		},
		mayCreate(dir, name) {
			if (!FS.isDir(dir.mode)) return 54;
			try {
				FS.lookupNode(dir, name);
				return 20;
			} catch (e) {}
			return FS.nodePermissions(dir, "wx");
		},
		mayDelete(dir, name, isdir) {
			var node;
			try {
				node = FS.lookupNode(dir, name);
			} catch (e) {
				return e.errno;
			}
			var errCode = FS.nodePermissions(dir, "wx");
			if (errCode) return errCode;
			if (isdir) {
				if (!FS.isDir(node.mode)) return 54;
				if (FS.isRoot(node) || FS.getPath(node) === FS.cwd()) return 10;
			} else if (FS.isDir(node.mode)) return 31;
			return 0;
		},
		mayOpen(node, flags) {
			if (!node) return 44;
			if (FS.isLink(node.mode)) return 32;
			else if (FS.isDir(node.mode)) {
				if (FS.flagsToPermissionString(flags) !== "r" || flags & 576) return 31;
			}
			return FS.nodePermissions(node, FS.flagsToPermissionString(flags));
		},
		checkOpExists(op, err$1) {
			if (!op) throw new FS.ErrnoError(err$1);
			return op;
		},
		MAX_OPEN_FDS: 4096,
		nextfd() {
			for (var fd = 0; fd <= FS.MAX_OPEN_FDS; fd++) if (!FS.streams[fd]) return fd;
			throw new FS.ErrnoError(33);
		},
		getStreamChecked(fd) {
			var stream = FS.getStream(fd);
			if (!stream) throw new FS.ErrnoError(8);
			return stream;
		},
		getStream: (fd) => FS.streams[fd],
		createStream(stream, fd = -1) {
			stream = Object.assign(new FS.FSStream(), stream);
			if (fd == -1) fd = FS.nextfd();
			stream.fd = fd;
			FS.streams[fd] = stream;
			return stream;
		},
		closeStream(fd) {
			FS.streams[fd] = null;
		},
		dupStream(origStream, fd = -1) {
			var stream = FS.createStream(origStream, fd);
			stream.stream_ops?.dup?.(stream);
			return stream;
		},
		doSetAttr(stream, node, attr) {
			var setattr = stream?.stream_ops.setattr;
			var arg = setattr ? stream : node;
			setattr ??= node.node_ops.setattr;
			FS.checkOpExists(setattr, 63);
			setattr(arg, attr);
		},
		chrdev_stream_ops: {
			open(stream) {
				stream.stream_ops = FS.getDevice(stream.node.rdev).stream_ops;
				stream.stream_ops.open?.(stream);
			},
			llseek() {
				throw new FS.ErrnoError(70);
			}
		},
		major: (dev) => dev >> 8,
		minor: (dev) => dev & 255,
		makedev: (ma, mi) => ma << 8 | mi,
		registerDevice(dev, ops) {
			FS.devices[dev] = { stream_ops: ops };
		},
		getDevice: (dev) => FS.devices[dev],
		getMounts(mount) {
			var mounts = [];
			var check = [mount];
			while (check.length) {
				var m = check.pop();
				mounts.push(m);
				check.push(...m.mounts);
			}
			return mounts;
		},
		syncfs(populate, callback) {
			if (typeof populate == "function") {
				callback = populate;
				populate = false;
			}
			FS.syncFSRequests++;
			if (FS.syncFSRequests > 1) err(`warning: ${FS.syncFSRequests} FS.syncfs operations in flight at once, probably just doing extra work`);
			var mounts = FS.getMounts(FS.root.mount);
			var completed = 0;
			function doCallback(errCode) {
				FS.syncFSRequests--;
				return callback(errCode);
			}
			function done(errCode) {
				if (errCode) {
					if (!done.errored) {
						done.errored = true;
						return doCallback(errCode);
					}
					return;
				}
				if (++completed >= mounts.length) doCallback(null);
			}
			for (var mount of mounts) if (mount.type.syncfs) mount.type.syncfs(mount, populate, done);
			else done(null);
		},
		mount(type, opts, mountpoint) {
			var root = mountpoint === "/";
			var pseudo = !mountpoint;
			var node;
			if (root && FS.root) throw new FS.ErrnoError(10);
			else if (!root && !pseudo) {
				var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
				mountpoint = lookup.path;
				node = lookup.node;
				if (FS.isMountpoint(node)) throw new FS.ErrnoError(10);
				if (!FS.isDir(node.mode)) throw new FS.ErrnoError(54);
			}
			var mount = {
				type,
				opts,
				mountpoint,
				mounts: []
			};
			var mountRoot = type.mount(mount);
			mountRoot.mount = mount;
			mount.root = mountRoot;
			if (root) FS.root = mountRoot;
			else if (node) {
				node.mounted = mount;
				if (node.mount) node.mount.mounts.push(mount);
			}
			return mountRoot;
		},
		unmount(mountpoint) {
			var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
			if (!FS.isMountpoint(lookup.node)) throw new FS.ErrnoError(28);
			var node = lookup.node;
			var mount = node.mounted;
			var mounts = FS.getMounts(mount);
			for (var [hash, current] of Object.entries(FS.nameTable)) while (current) {
				var next = current.name_next;
				if (mounts.includes(current.mount)) FS.destroyNode(current);
				current = next;
			}
			node.mounted = null;
			var idx = node.mount.mounts.indexOf(mount);
			node.mount.mounts.splice(idx, 1);
		},
		lookup(parent, name) {
			return parent.node_ops.lookup(parent, name);
		},
		mknod(path, mode, dev) {
			var parent = FS.lookupPath(path, { parent: true }).node;
			var name = PATH.basename(path);
			if (!name) throw new FS.ErrnoError(28);
			if (name === "." || name === "..") throw new FS.ErrnoError(20);
			var errCode = FS.mayCreate(parent, name);
			if (errCode) throw new FS.ErrnoError(errCode);
			if (!parent.node_ops.mknod) throw new FS.ErrnoError(63);
			return parent.node_ops.mknod(parent, name, mode, dev);
		},
		statfs(path) {
			return FS.statfsNode(FS.lookupPath(path, { follow: true }).node);
		},
		statfsStream(stream) {
			return FS.statfsNode(stream.node);
		},
		statfsNode(node) {
			var rtn = {
				bsize: 4096,
				frsize: 4096,
				blocks: 1e6,
				bfree: 5e5,
				bavail: 5e5,
				files: FS.nextInode,
				ffree: FS.nextInode - 1,
				fsid: 42,
				flags: 2,
				namelen: 255
			};
			if (node.node_ops.statfs) Object.assign(rtn, node.node_ops.statfs(node.mount.opts.root));
			return rtn;
		},
		create(path, mode = 438) {
			mode &= 4095;
			mode |= 32768;
			return FS.mknod(path, mode, 0);
		},
		mkdir(path, mode = 511) {
			mode &= 1023;
			mode |= 16384;
			return FS.mknod(path, mode, 0);
		},
		mkdirTree(path, mode) {
			var dirs = path.split("/");
			var d = "";
			for (var dir of dirs) {
				if (!dir) continue;
				if (d || PATH.isAbs(path)) d += "/";
				d += dir;
				try {
					FS.mkdir(d, mode);
				} catch (e) {
					if (e.errno != 20) throw e;
				}
			}
		},
		mkdev(path, mode, dev) {
			if (typeof dev == "undefined") {
				dev = mode;
				mode = 438;
			}
			mode |= 8192;
			return FS.mknod(path, mode, dev);
		},
		symlink(oldpath, newpath) {
			if (!PATH_FS.resolve(oldpath)) throw new FS.ErrnoError(44);
			var parent = FS.lookupPath(newpath, { parent: true }).node;
			if (!parent) throw new FS.ErrnoError(44);
			var newname = PATH.basename(newpath);
			var errCode = FS.mayCreate(parent, newname);
			if (errCode) throw new FS.ErrnoError(errCode);
			if (!parent.node_ops.symlink) throw new FS.ErrnoError(63);
			return parent.node_ops.symlink(parent, newname, oldpath);
		},
		rename(old_path, new_path) {
			var old_dirname = PATH.dirname(old_path);
			var new_dirname = PATH.dirname(new_path);
			var old_name = PATH.basename(old_path);
			var new_name = PATH.basename(new_path);
			var lookup = FS.lookupPath(old_path, { parent: true }), old_dir = lookup.node, new_dir;
			lookup = FS.lookupPath(new_path, { parent: true });
			new_dir = lookup.node;
			if (!old_dir || !new_dir) throw new FS.ErrnoError(44);
			if (old_dir.mount !== new_dir.mount) throw new FS.ErrnoError(75);
			var old_node = FS.lookupNode(old_dir, old_name);
			var relative = PATH_FS.relative(old_path, new_dirname);
			if (relative.charAt(0) !== ".") throw new FS.ErrnoError(28);
			relative = PATH_FS.relative(new_path, old_dirname);
			if (relative.charAt(0) !== ".") throw new FS.ErrnoError(55);
			var new_node;
			try {
				new_node = FS.lookupNode(new_dir, new_name);
			} catch (e) {}
			if (old_node === new_node) return;
			var isdir = FS.isDir(old_node.mode);
			var errCode = FS.mayDelete(old_dir, old_name, isdir);
			if (errCode) throw new FS.ErrnoError(errCode);
			errCode = new_node ? FS.mayDelete(new_dir, new_name, isdir) : FS.mayCreate(new_dir, new_name);
			if (errCode) throw new FS.ErrnoError(errCode);
			if (!old_dir.node_ops.rename) throw new FS.ErrnoError(63);
			if (FS.isMountpoint(old_node) || new_node && FS.isMountpoint(new_node)) throw new FS.ErrnoError(10);
			if (new_dir !== old_dir) {
				errCode = FS.nodePermissions(old_dir, "w");
				if (errCode) throw new FS.ErrnoError(errCode);
			}
			FS.hashRemoveNode(old_node);
			try {
				old_dir.node_ops.rename(old_node, new_dir, new_name);
				old_node.parent = new_dir;
			} catch (e) {
				throw e;
			} finally {
				FS.hashAddNode(old_node);
			}
		},
		rmdir(path) {
			var parent = FS.lookupPath(path, { parent: true }).node;
			var name = PATH.basename(path);
			var node = FS.lookupNode(parent, name);
			var errCode = FS.mayDelete(parent, name, true);
			if (errCode) throw new FS.ErrnoError(errCode);
			if (!parent.node_ops.rmdir) throw new FS.ErrnoError(63);
			if (FS.isMountpoint(node)) throw new FS.ErrnoError(10);
			parent.node_ops.rmdir(parent, name);
			FS.destroyNode(node);
		},
		readdir(path) {
			var node = FS.lookupPath(path, { follow: true }).node;
			return FS.checkOpExists(node.node_ops.readdir, 54)(node);
		},
		unlink(path) {
			var parent = FS.lookupPath(path, { parent: true }).node;
			if (!parent) throw new FS.ErrnoError(44);
			var name = PATH.basename(path);
			var node = FS.lookupNode(parent, name);
			var errCode = FS.mayDelete(parent, name, false);
			if (errCode) throw new FS.ErrnoError(errCode);
			if (!parent.node_ops.unlink) throw new FS.ErrnoError(63);
			if (FS.isMountpoint(node)) throw new FS.ErrnoError(10);
			parent.node_ops.unlink(parent, name);
			FS.destroyNode(node);
		},
		readlink(path) {
			var link = FS.lookupPath(path).node;
			if (!link) throw new FS.ErrnoError(44);
			if (!link.node_ops.readlink) throw new FS.ErrnoError(28);
			return link.node_ops.readlink(link);
		},
		stat(path, dontFollow) {
			var node = FS.lookupPath(path, { follow: !dontFollow }).node;
			return FS.checkOpExists(node.node_ops.getattr, 63)(node);
		},
		fstat(fd) {
			var stream = FS.getStreamChecked(fd);
			var node = stream.node;
			var getattr = stream.stream_ops.getattr;
			var arg = getattr ? stream : node;
			getattr ??= node.node_ops.getattr;
			FS.checkOpExists(getattr, 63);
			return getattr(arg);
		},
		lstat(path) {
			return FS.stat(path, true);
		},
		doChmod(stream, node, mode, dontFollow) {
			FS.doSetAttr(stream, node, {
				mode: mode & 4095 | node.mode & -4096,
				ctime: Date.now(),
				dontFollow
			});
		},
		chmod(path, mode, dontFollow) {
			var node;
			if (typeof path == "string") node = FS.lookupPath(path, { follow: !dontFollow }).node;
			else node = path;
			FS.doChmod(null, node, mode, dontFollow);
		},
		lchmod(path, mode) {
			FS.chmod(path, mode, true);
		},
		fchmod(fd, mode) {
			var stream = FS.getStreamChecked(fd);
			FS.doChmod(stream, stream.node, mode, false);
		},
		doChown(stream, node, dontFollow) {
			FS.doSetAttr(stream, node, {
				timestamp: Date.now(),
				dontFollow
			});
		},
		chown(path, uid, gid, dontFollow) {
			var node;
			if (typeof path == "string") node = FS.lookupPath(path, { follow: !dontFollow }).node;
			else node = path;
			FS.doChown(null, node, dontFollow);
		},
		lchown(path, uid, gid) {
			FS.chown(path, uid, gid, true);
		},
		fchown(fd, uid, gid) {
			var stream = FS.getStreamChecked(fd);
			FS.doChown(stream, stream.node, false);
		},
		doTruncate(stream, node, len) {
			if (FS.isDir(node.mode)) throw new FS.ErrnoError(31);
			if (!FS.isFile(node.mode)) throw new FS.ErrnoError(28);
			var errCode = FS.nodePermissions(node, "w");
			if (errCode) throw new FS.ErrnoError(errCode);
			FS.doSetAttr(stream, node, {
				size: len,
				timestamp: Date.now()
			});
		},
		truncate(path, len) {
			if (len < 0) throw new FS.ErrnoError(28);
			var node;
			if (typeof path == "string") node = FS.lookupPath(path, { follow: true }).node;
			else node = path;
			FS.doTruncate(null, node, len);
		},
		ftruncate(fd, len) {
			var stream = FS.getStreamChecked(fd);
			if (len < 0 || (stream.flags & 2097155) === 0) throw new FS.ErrnoError(28);
			FS.doTruncate(stream, stream.node, len);
		},
		utime(path, atime, mtime) {
			var node = FS.lookupPath(path, { follow: true }).node;
			FS.checkOpExists(node.node_ops.setattr, 63)(node, {
				atime,
				mtime
			});
		},
		open(path, flags, mode = 438) {
			if (path === "") throw new FS.ErrnoError(44);
			flags = typeof flags == "string" ? FS_modeStringToFlags(flags) : flags;
			if (flags & 64) mode = mode & 4095 | 32768;
			else mode = 0;
			var node;
			var isDirPath;
			if (typeof path == "object") node = path;
			else {
				isDirPath = path.endsWith("/");
				var lookup = FS.lookupPath(path, {
					follow: !(flags & 131072),
					noent_okay: true
				});
				node = lookup.node;
				path = lookup.path;
			}
			var created = false;
			if (flags & 64) if (node) {
				if (flags & 128) throw new FS.ErrnoError(20);
			} else if (isDirPath) throw new FS.ErrnoError(31);
			else {
				node = FS.mknod(path, mode | 511, 0);
				created = true;
			}
			if (!node) throw new FS.ErrnoError(44);
			if (FS.isChrdev(node.mode)) flags &= -513;
			if (flags & 65536 && !FS.isDir(node.mode)) throw new FS.ErrnoError(54);
			if (!created) {
				var errCode = FS.mayOpen(node, flags);
				if (errCode) throw new FS.ErrnoError(errCode);
			}
			if (flags & 512 && !created) FS.truncate(node, 0);
			flags &= -131713;
			var stream = FS.createStream({
				node,
				path: FS.getPath(node),
				flags,
				seekable: true,
				position: 0,
				stream_ops: node.stream_ops,
				ungotten: [],
				error: false
			});
			if (stream.stream_ops.open) stream.stream_ops.open(stream);
			if (created) FS.chmod(node, mode & 511);
			if (Module$1["logReadFiles"] && !(flags & 1)) {
				if (!(path in FS.readFiles)) FS.readFiles[path] = 1;
			}
			return stream;
		},
		close(stream) {
			if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
			if (stream.getdents) stream.getdents = null;
			try {
				if (stream.stream_ops.close) stream.stream_ops.close(stream);
			} catch (e) {
				throw e;
			} finally {
				FS.closeStream(stream.fd);
			}
			stream.fd = null;
		},
		isClosed(stream) {
			return stream.fd === null;
		},
		llseek(stream, offset, whence) {
			if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
			if (!stream.seekable || !stream.stream_ops.llseek) throw new FS.ErrnoError(70);
			if (whence != 0 && whence != 1 && whence != 2) throw new FS.ErrnoError(28);
			stream.position = stream.stream_ops.llseek(stream, offset, whence);
			stream.ungotten = [];
			return stream.position;
		},
		read(stream, buffer, offset, length, position) {
			if (length < 0 || position < 0) throw new FS.ErrnoError(28);
			if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
			if ((stream.flags & 2097155) === 1) throw new FS.ErrnoError(8);
			if (FS.isDir(stream.node.mode)) throw new FS.ErrnoError(31);
			if (!stream.stream_ops.read) throw new FS.ErrnoError(28);
			var seeking = typeof position != "undefined";
			if (!seeking) position = stream.position;
			else if (!stream.seekable) throw new FS.ErrnoError(70);
			var bytesRead = stream.stream_ops.read(stream, buffer, offset, length, position);
			if (!seeking) stream.position += bytesRead;
			return bytesRead;
		},
		write(stream, buffer, offset, length, position, canOwn) {
			if (length < 0 || position < 0) throw new FS.ErrnoError(28);
			if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
			if ((stream.flags & 2097155) === 0) throw new FS.ErrnoError(8);
			if (FS.isDir(stream.node.mode)) throw new FS.ErrnoError(31);
			if (!stream.stream_ops.write) throw new FS.ErrnoError(28);
			if (stream.seekable && stream.flags & 1024) FS.llseek(stream, 0, 2);
			var seeking = typeof position != "undefined";
			if (!seeking) position = stream.position;
			else if (!stream.seekable) throw new FS.ErrnoError(70);
			var bytesWritten = stream.stream_ops.write(stream, buffer, offset, length, position, canOwn);
			if (!seeking) stream.position += bytesWritten;
			return bytesWritten;
		},
		mmap(stream, length, position, prot, flags) {
			if ((prot & 2) !== 0 && (flags & 2) === 0 && (stream.flags & 2097155) !== 2) throw new FS.ErrnoError(2);
			if ((stream.flags & 2097155) === 1) throw new FS.ErrnoError(2);
			if (!stream.stream_ops.mmap) throw new FS.ErrnoError(43);
			if (!length) throw new FS.ErrnoError(28);
			return stream.stream_ops.mmap(stream, length, position, prot, flags);
		},
		msync(stream, buffer, offset, length, mmapFlags) {
			if (!stream.stream_ops.msync) return 0;
			return stream.stream_ops.msync(stream, buffer, offset, length, mmapFlags);
		},
		ioctl(stream, cmd, arg) {
			if (!stream.stream_ops.ioctl) throw new FS.ErrnoError(59);
			return stream.stream_ops.ioctl(stream, cmd, arg);
		},
		readFile(path, opts = {}) {
			opts.flags = opts.flags || 0;
			opts.encoding = opts.encoding || "binary";
			if (opts.encoding !== "utf8" && opts.encoding !== "binary") abort(`Invalid encoding type "${opts.encoding}"`);
			var stream = FS.open(path, opts.flags);
			var length = FS.stat(path).size;
			var buf = new Uint8Array(length);
			FS.read(stream, buf, 0, length, 0);
			if (opts.encoding === "utf8") buf = UTF8ArrayToString(buf);
			FS.close(stream);
			return buf;
		},
		writeFile(path, data, opts = {}) {
			opts.flags = opts.flags || 577;
			var stream = FS.open(path, opts.flags, opts.mode);
			if (typeof data == "string") data = new Uint8Array(intArrayFromString(data, true));
			if (ArrayBuffer.isView(data)) FS.write(stream, data, 0, data.byteLength, void 0, opts.canOwn);
			else abort("Unsupported data type");
			FS.close(stream);
		},
		cwd: () => FS.currentPath,
		chdir(path) {
			var lookup = FS.lookupPath(path, { follow: true });
			if (lookup.node === null) throw new FS.ErrnoError(44);
			if (!FS.isDir(lookup.node.mode)) throw new FS.ErrnoError(54);
			var errCode = FS.nodePermissions(lookup.node, "x");
			if (errCode) throw new FS.ErrnoError(errCode);
			FS.currentPath = lookup.path;
		},
		createDefaultDirectories() {
			FS.mkdir("/tmp");
			FS.mkdir("/home");
			FS.mkdir("/home/web_user");
		},
		createDefaultDevices() {
			FS.mkdir("/dev");
			FS.registerDevice(FS.makedev(1, 3), {
				read: () => 0,
				write: (stream, buffer, offset, length, pos) => length,
				llseek: () => 0
			});
			FS.mkdev("/dev/null", FS.makedev(1, 3));
			TTY.register(FS.makedev(5, 0), TTY.default_tty_ops);
			TTY.register(FS.makedev(6, 0), TTY.default_tty1_ops);
			FS.mkdev("/dev/tty", FS.makedev(5, 0));
			FS.mkdev("/dev/tty1", FS.makedev(6, 0));
			var randomBuffer = new Uint8Array(1024), randomLeft = 0;
			var randomByte = () => {
				if (randomLeft === 0) {
					randomFill(randomBuffer);
					randomLeft = randomBuffer.byteLength;
				}
				return randomBuffer[--randomLeft];
			};
			FS.createDevice("/dev", "random", randomByte);
			FS.createDevice("/dev", "urandom", randomByte);
			FS.mkdir("/dev/shm");
			FS.mkdir("/dev/shm/tmp");
		},
		createSpecialDirectories() {
			FS.mkdir("/proc");
			var proc_self = FS.mkdir("/proc/self");
			FS.mkdir("/proc/self/fd");
			FS.mount({ mount() {
				var node = FS.createNode(proc_self, "fd", 16895, 73);
				node.stream_ops = { llseek: MEMFS.stream_ops.llseek };
				node.node_ops = {
					lookup(parent, name) {
						var fd = +name;
						var stream = FS.getStreamChecked(fd);
						var ret = {
							parent: null,
							mount: { mountpoint: "fake" },
							node_ops: { readlink: () => stream.path },
							id: fd + 1
						};
						ret.parent = ret;
						return ret;
					},
					readdir() {
						return Array.from(FS.streams.entries()).filter(([k, v]) => v).map(([k, v]) => k.toString());
					}
				};
				return node;
			} }, {}, "/proc/self/fd");
		},
		createStandardStreams(input, output, error) {
			if (input) FS.createDevice("/dev", "stdin", input);
			else FS.symlink("/dev/tty", "/dev/stdin");
			if (output) FS.createDevice("/dev", "stdout", null, output);
			else FS.symlink("/dev/tty", "/dev/stdout");
			if (error) FS.createDevice("/dev", "stderr", null, error);
			else FS.symlink("/dev/tty1", "/dev/stderr");
			FS.open("/dev/stdin", 0);
			FS.open("/dev/stdout", 1);
			FS.open("/dev/stderr", 1);
		},
		staticInit() {
			FS.nameTable = new Array(4096);
			FS.mount(MEMFS, {}, "/");
			FS.createDefaultDirectories();
			FS.createDefaultDevices();
			FS.createSpecialDirectories();
			FS.filesystems = { MEMFS };
		},
		init(input, output, error) {
			FS.initialized = true;
			input ??= Module$1["stdin"];
			output ??= Module$1["stdout"];
			error ??= Module$1["stderr"];
			FS.createStandardStreams(input, output, error);
		},
		quit() {
			FS.initialized = false;
			for (var stream of FS.streams) if (stream) FS.close(stream);
		},
		findObject(path, dontResolveLastLink) {
			var ret = FS.analyzePath(path, dontResolveLastLink);
			if (!ret.exists) return null;
			return ret.object;
		},
		analyzePath(path, dontResolveLastLink) {
			try {
				var lookup = FS.lookupPath(path, { follow: !dontResolveLastLink });
				path = lookup.path;
			} catch (e) {}
			var ret = {
				isRoot: false,
				exists: false,
				error: 0,
				name: null,
				path: null,
				object: null,
				parentExists: false,
				parentPath: null,
				parentObject: null
			};
			try {
				var lookup = FS.lookupPath(path, { parent: true });
				ret.parentExists = true;
				ret.parentPath = lookup.path;
				ret.parentObject = lookup.node;
				ret.name = PATH.basename(path);
				lookup = FS.lookupPath(path, { follow: !dontResolveLastLink });
				ret.exists = true;
				ret.path = lookup.path;
				ret.object = lookup.node;
				ret.name = lookup.node.name;
				ret.isRoot = lookup.path === "/";
			} catch (e) {
				ret.error = e.errno;
			}
			return ret;
		},
		createPath(parent, path, canRead, canWrite) {
			parent = typeof parent == "string" ? parent : FS.getPath(parent);
			var parts = path.split("/").reverse();
			while (parts.length) {
				var part = parts.pop();
				if (!part) continue;
				var current = PATH.join2(parent, part);
				try {
					FS.mkdir(current);
				} catch (e) {
					if (e.errno != 20) throw e;
				}
				parent = current;
			}
			return current;
		},
		createFile(parent, name, properties, canRead, canWrite) {
			var path = PATH.join2(typeof parent == "string" ? parent : FS.getPath(parent), name);
			var mode = FS_getMode(canRead, canWrite);
			return FS.create(path, mode);
		},
		createDataFile(parent, name, data, canRead, canWrite, canOwn) {
			var path = name;
			if (parent) {
				parent = typeof parent == "string" ? parent : FS.getPath(parent);
				path = name ? PATH.join2(parent, name) : parent;
			}
			var mode = FS_getMode(canRead, canWrite);
			var node = FS.create(path, mode);
			if (data) {
				if (typeof data == "string") {
					var arr = new Array(data.length);
					for (var i = 0, len = data.length; i < len; ++i) arr[i] = data.charCodeAt(i);
					data = arr;
				}
				FS.chmod(node, mode | 146);
				var stream = FS.open(node, 577);
				FS.write(stream, data, 0, data.length, 0, canOwn);
				FS.close(stream);
				FS.chmod(node, mode);
			}
		},
		createDevice(parent, name, input, output) {
			var path = PATH.join2(typeof parent == "string" ? parent : FS.getPath(parent), name);
			var mode = FS_getMode(!!input, !!output);
			FS.createDevice.major ??= 64;
			var dev = FS.makedev(FS.createDevice.major++, 0);
			FS.registerDevice(dev, {
				open(stream) {
					stream.seekable = false;
				},
				close(stream) {
					if (output?.buffer?.length) output(10);
				},
				read(stream, buffer, offset, length, pos) {
					var bytesRead = 0;
					for (var i = 0; i < length; i++) {
						var result;
						try {
							result = input();
						} catch (e) {
							throw new FS.ErrnoError(29);
						}
						if (result === void 0 && bytesRead === 0) throw new FS.ErrnoError(6);
						if (result === null || result === void 0) break;
						bytesRead++;
						buffer[offset + i] = result;
					}
					if (bytesRead) stream.node.atime = Date.now();
					return bytesRead;
				},
				write(stream, buffer, offset, length, pos) {
					for (var i = 0; i < length; i++) try {
						output(buffer[offset + i]);
					} catch (e) {
						throw new FS.ErrnoError(29);
					}
					if (length) stream.node.mtime = stream.node.ctime = Date.now();
					return i;
				}
			});
			return FS.mkdev(path, mode, dev);
		},
		forceLoadFile(obj) {
			if (obj.isDevice || obj.isFolder || obj.link || obj.contents) return true;
			if (globalThis.XMLHttpRequest) abort("Lazy loading should have been performed (contents set) in createLazyFile, but it was not. Lazy loading only works in web workers. Use --embed-file or --preload-file in emcc on the main thread.");
			else try {
				obj.contents = readBinary(obj.url);
			} catch (e) {
				throw new FS.ErrnoError(29);
			}
		},
		createLazyFile(parent, name, url, canRead, canWrite) {
			class LazyUint8Array {
				lengthKnown = false;
				chunks = [];
				get(idx) {
					if (idx > this.length - 1 || idx < 0) return;
					var chunkOffset = idx % this.chunkSize;
					var chunkNum = idx / this.chunkSize | 0;
					return this.getter(chunkNum)[chunkOffset];
				}
				setDataGetter(getter) {
					this.getter = getter;
				}
				cacheLength() {
					var xhr = new XMLHttpRequest();
					xhr.open("HEAD", url, false);
					xhr.send(null);
					if (!(xhr.status >= 200 && xhr.status < 300 || xhr.status === 304)) abort("Couldn't load " + url + ". Status: " + xhr.status);
					var datalength = Number(xhr.getResponseHeader("Content-length"));
					var header;
					var hasByteServing = (header = xhr.getResponseHeader("Accept-Ranges")) && header === "bytes";
					var usesGzip = (header = xhr.getResponseHeader("Content-Encoding")) && header === "gzip";
					var chunkSize = 1024 * 1024;
					if (!hasByteServing) chunkSize = datalength;
					var doXHR = (from, to) => {
						if (from > to) abort("invalid range (" + from + ", " + to + ") or no bytes requested!");
						if (to > datalength - 1) abort("only " + datalength + " bytes available! programmer error!");
						var xhr$1 = new XMLHttpRequest();
						xhr$1.open("GET", url, false);
						if (datalength !== chunkSize) xhr$1.setRequestHeader("Range", "bytes=" + from + "-" + to);
						xhr$1.responseType = "arraybuffer";
						if (xhr$1.overrideMimeType) xhr$1.overrideMimeType("text/plain; charset=x-user-defined");
						xhr$1.send(null);
						if (!(xhr$1.status >= 200 && xhr$1.status < 300 || xhr$1.status === 304)) abort("Couldn't load " + url + ". Status: " + xhr$1.status);
						if (xhr$1.response !== void 0) return new Uint8Array(xhr$1.response || []);
						return intArrayFromString(xhr$1.responseText || "", true);
					};
					var lazyArray = this;
					lazyArray.setDataGetter((chunkNum) => {
						var start = chunkNum * chunkSize;
						var end = (chunkNum + 1) * chunkSize - 1;
						end = Math.min(end, datalength - 1);
						if (typeof lazyArray.chunks[chunkNum] == "undefined") lazyArray.chunks[chunkNum] = doXHR(start, end);
						if (typeof lazyArray.chunks[chunkNum] == "undefined") abort("doXHR failed!");
						return lazyArray.chunks[chunkNum];
					});
					if (usesGzip || !datalength) {
						chunkSize = datalength = 1;
						datalength = this.getter(0).length;
						chunkSize = datalength;
						out("LazyFiles on gzip forces download of the whole file when length is accessed");
					}
					this._length = datalength;
					this._chunkSize = chunkSize;
					this.lengthKnown = true;
				}
				get length() {
					if (!this.lengthKnown) this.cacheLength();
					return this._length;
				}
				get chunkSize() {
					if (!this.lengthKnown) this.cacheLength();
					return this._chunkSize;
				}
			}
			if (globalThis.XMLHttpRequest) {
				if (!ENVIRONMENT_IS_WORKER) abort("Cannot do synchronous binary XHRs outside webworkers in modern browsers. Use --embed-file or --preload-file in emcc");
				var properties = {
					isDevice: false,
					contents: new LazyUint8Array()
				};
			} else var properties = {
				isDevice: false,
				url
			};
			var node = FS.createFile(parent, name, properties, canRead, canWrite);
			if (properties.contents) node.contents = properties.contents;
			else if (properties.url) {
				node.contents = null;
				node.url = properties.url;
			}
			Object.defineProperties(node, { usedBytes: { get: function() {
				return this.contents.length;
			} } });
			var stream_ops = {};
			for (const [key, fn] of Object.entries(node.stream_ops)) stream_ops[key] = (...args) => {
				FS.forceLoadFile(node);
				return fn(...args);
			};
			function writeChunks(stream, buffer, offset, length, position) {
				var contents = stream.node.contents;
				if (position >= contents.length) return 0;
				var size = Math.min(contents.length - position, length);
				if (contents.slice) for (var i = 0; i < size; i++) buffer[offset + i] = contents[position + i];
				else for (var i = 0; i < size; i++) buffer[offset + i] = contents.get(position + i);
				return size;
			}
			stream_ops.read = (stream, buffer, offset, length, position) => {
				FS.forceLoadFile(node);
				return writeChunks(stream, buffer, offset, length, position);
			};
			stream_ops.mmap = (stream, length, position, prot, flags) => {
				FS.forceLoadFile(node);
				var ptr = mmapAlloc(length);
				if (!ptr) throw new FS.ErrnoError(48);
				writeChunks(stream, HEAP8, ptr, length, position);
				return {
					ptr,
					allocated: true
				};
			};
			node.stream_ops = stream_ops;
			return node;
		}
	};
	var UTF8ToString = (ptr, maxBytesToRead, ignoreNul) => ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead, ignoreNul) : "";
	var SYSCALLS = {
		calculateAt(dirfd, path, allowEmpty) {
			if (PATH.isAbs(path)) return path;
			var dir;
			if (dirfd === -100) dir = FS.cwd();
			else dir = SYSCALLS.getStreamFromFD(dirfd).path;
			if (path.length == 0) {
				if (!allowEmpty) throw new FS.ErrnoError(44);
				return dir;
			}
			return dir + "/" + path;
		},
		writeStat(buf, stat) {
			HEAPU32[buf >> 2] = stat.dev;
			HEAPU32[buf + 4 >> 2] = stat.mode;
			HEAPU32[buf + 8 >> 2] = stat.nlink;
			HEAPU32[buf + 12 >> 2] = stat.uid;
			HEAPU32[buf + 16 >> 2] = stat.gid;
			HEAPU32[buf + 20 >> 2] = stat.rdev;
			HEAP64[buf + 24 >> 3] = BigInt(stat.size);
			HEAP32[buf + 32 >> 2] = 4096;
			HEAP32[buf + 36 >> 2] = stat.blocks;
			var atime = stat.atime.getTime();
			var mtime = stat.mtime.getTime();
			var ctime = stat.ctime.getTime();
			HEAP64[buf + 40 >> 3] = BigInt(Math.floor(atime / 1e3));
			HEAPU32[buf + 48 >> 2] = atime % 1e3 * 1e3 * 1e3;
			HEAP64[buf + 56 >> 3] = BigInt(Math.floor(mtime / 1e3));
			HEAPU32[buf + 64 >> 2] = mtime % 1e3 * 1e3 * 1e3;
			HEAP64[buf + 72 >> 3] = BigInt(Math.floor(ctime / 1e3));
			HEAPU32[buf + 80 >> 2] = ctime % 1e3 * 1e3 * 1e3;
			HEAP64[buf + 88 >> 3] = BigInt(stat.ino);
			return 0;
		},
		writeStatFs(buf, stats) {
			HEAPU32[buf + 4 >> 2] = stats.bsize;
			HEAPU32[buf + 60 >> 2] = stats.bsize;
			HEAP64[buf + 8 >> 3] = BigInt(stats.blocks);
			HEAP64[buf + 16 >> 3] = BigInt(stats.bfree);
			HEAP64[buf + 24 >> 3] = BigInt(stats.bavail);
			HEAP64[buf + 32 >> 3] = BigInt(stats.files);
			HEAP64[buf + 40 >> 3] = BigInt(stats.ffree);
			HEAPU32[buf + 48 >> 2] = stats.fsid;
			HEAPU32[buf + 64 >> 2] = stats.flags;
			HEAPU32[buf + 56 >> 2] = stats.namelen;
		},
		doMsync(addr, stream, len, flags, offset) {
			if (!FS.isFile(stream.node.mode)) throw new FS.ErrnoError(43);
			if (flags & 2) return 0;
			var buffer = HEAPU8.slice(addr, addr + len);
			FS.msync(stream, buffer, offset, len, flags);
		},
		getStreamFromFD(fd) {
			return FS.getStreamChecked(fd);
		},
		varargs: void 0,
		getStr(ptr) {
			return UTF8ToString(ptr);
		}
	};
	function ___syscall_fcntl64(fd, cmd, varargs) {
		SYSCALLS.varargs = varargs;
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			switch (cmd) {
				case 0:
					var arg = syscallGetVarargI();
					if (arg < 0) return -28;
					while (FS.streams[arg]) arg++;
					return FS.dupStream(stream, arg).fd;
				case 1:
				case 2: return 0;
				case 3: return stream.flags;
				case 4:
					var arg = syscallGetVarargI();
					stream.flags |= arg;
					return 0;
				case 12:
					var arg = syscallGetVarargP();
					var offset = 0;
					HEAP16[arg + offset >> 1] = 2;
					return 0;
				case 13:
				case 14: return 0;
			}
			return -28;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_fstat64(fd, buf) {
		try {
			return SYSCALLS.writeStat(buf, FS.fstat(fd));
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	var stringToUTF8 = (str, outPtr, maxBytesToWrite) => stringToUTF8Array(str, HEAPU8, outPtr, maxBytesToWrite);
	function ___syscall_getcwd(buf, size) {
		try {
			if (size === 0) return -28;
			var cwd = FS.cwd();
			var cwdLengthInBytes = lengthBytesUTF8(cwd) + 1;
			if (size < cwdLengthInBytes) return -68;
			stringToUTF8(cwd, buf, size);
			return cwdLengthInBytes;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_getdents64(fd, dirp, count) {
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			stream.getdents ||= FS.readdir(stream.path);
			var struct_size = 280;
			var pos = 0;
			var off = FS.llseek(stream, 0, 1);
			var startIdx = Math.floor(off / struct_size);
			var endIdx = Math.min(stream.getdents.length, startIdx + Math.floor(count / struct_size));
			for (var idx = startIdx; idx < endIdx; idx++) {
				var id;
				var type;
				var name = stream.getdents[idx];
				if (name === ".") {
					id = stream.node.id;
					type = 4;
				} else if (name === "..") {
					id = FS.lookupPath(stream.path, { parent: true }).node.id;
					type = 4;
				} else {
					var child;
					try {
						child = FS.lookupNode(stream.node, name);
					} catch (e) {
						if (e?.errno === 28) continue;
						throw e;
					}
					id = child.id;
					type = FS.isChrdev(child.mode) ? 2 : FS.isDir(child.mode) ? 4 : FS.isLink(child.mode) ? 10 : 8;
				}
				HEAP64[dirp + pos >> 3] = BigInt(id);
				HEAP64[dirp + pos + 8 >> 3] = BigInt((idx + 1) * struct_size);
				HEAP16[dirp + pos + 16 >> 1] = 280;
				HEAP8[dirp + pos + 18] = type;
				stringToUTF8(name, dirp + pos + 19, 256);
				pos += struct_size;
			}
			FS.llseek(stream, idx * struct_size, 0);
			return pos;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_ioctl(fd, op, varargs) {
		SYSCALLS.varargs = varargs;
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			switch (op) {
				case 21509:
					if (!stream.tty) return -59;
					return 0;
				case 21505:
					if (!stream.tty) return -59;
					if (stream.tty.ops.ioctl_tcgets) {
						var termios = stream.tty.ops.ioctl_tcgets(stream);
						var argp = syscallGetVarargP();
						HEAP32[argp >> 2] = termios.c_iflag || 0;
						HEAP32[argp + 4 >> 2] = termios.c_oflag || 0;
						HEAP32[argp + 8 >> 2] = termios.c_cflag || 0;
						HEAP32[argp + 12 >> 2] = termios.c_lflag || 0;
						for (var i = 0; i < 32; i++) HEAP8[argp + i + 17] = termios.c_cc[i] || 0;
						return 0;
					}
					return 0;
				case 21510:
				case 21511:
				case 21512:
					if (!stream.tty) return -59;
					return 0;
				case 21506:
				case 21507:
				case 21508:
					if (!stream.tty) return -59;
					if (stream.tty.ops.ioctl_tcsets) {
						var argp = syscallGetVarargP();
						var c_iflag = HEAP32[argp >> 2];
						var c_oflag = HEAP32[argp + 4 >> 2];
						var c_cflag = HEAP32[argp + 8 >> 2];
						var c_lflag = HEAP32[argp + 12 >> 2];
						var c_cc = [];
						for (var i = 0; i < 32; i++) c_cc.push(HEAP8[argp + i + 17]);
						return stream.tty.ops.ioctl_tcsets(stream.tty, op, {
							c_iflag,
							c_oflag,
							c_cflag,
							c_lflag,
							c_cc
						});
					}
					return 0;
				case 21519:
					if (!stream.tty) return -59;
					var argp = syscallGetVarargP();
					HEAP32[argp >> 2] = 0;
					return 0;
				case 21520:
					if (!stream.tty) return -59;
					return -28;
				case 21537:
				case 21531:
					var argp = syscallGetVarargP();
					return FS.ioctl(stream, op, argp);
				case 21523:
					if (!stream.tty) return -59;
					if (stream.tty.ops.ioctl_tiocgwinsz) {
						var winsize = stream.tty.ops.ioctl_tiocgwinsz(stream.tty);
						var argp = syscallGetVarargP();
						HEAP16[argp >> 1] = winsize[0];
						HEAP16[argp + 2 >> 1] = winsize[1];
					}
					return 0;
				case 21524:
					if (!stream.tty) return -59;
					return 0;
				case 21515:
					if (!stream.tty) return -59;
					return 0;
				default: return -28;
			}
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_lstat64(path, buf) {
		try {
			path = SYSCALLS.getStr(path);
			return SYSCALLS.writeStat(buf, FS.lstat(path));
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_mkdirat(dirfd, path, mode) {
		try {
			path = SYSCALLS.getStr(path);
			path = SYSCALLS.calculateAt(dirfd, path);
			FS.mkdir(path, mode, 0);
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_newfstatat(dirfd, path, buf, flags) {
		try {
			path = SYSCALLS.getStr(path);
			var nofollow = flags & 256;
			var allowEmpty = flags & 4096;
			flags = flags & -6401;
			path = SYSCALLS.calculateAt(dirfd, path, allowEmpty);
			return SYSCALLS.writeStat(buf, nofollow ? FS.lstat(path) : FS.stat(path));
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_openat(dirfd, path, flags, varargs) {
		SYSCALLS.varargs = varargs;
		try {
			path = SYSCALLS.getStr(path);
			path = SYSCALLS.calculateAt(dirfd, path);
			var mode = varargs ? syscallGetVarargI() : 0;
			return FS.open(path, flags, mode).fd;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_readlinkat(dirfd, path, buf, bufsize) {
		try {
			path = SYSCALLS.getStr(path);
			path = SYSCALLS.calculateAt(dirfd, path);
			if (bufsize <= 0) return -28;
			var ret = FS.readlink(path);
			var len = Math.min(bufsize, lengthBytesUTF8(ret));
			var endChar = HEAP8[buf + len];
			stringToUTF8(ret, buf, bufsize + 1);
			HEAP8[buf + len] = endChar;
			return len;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_rmdir(path) {
		try {
			path = SYSCALLS.getStr(path);
			FS.rmdir(path);
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_stat64(path, buf) {
		try {
			path = SYSCALLS.getStr(path);
			return SYSCALLS.writeStat(buf, FS.stat(path));
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function ___syscall_unlinkat(dirfd, path, flags) {
		try {
			path = SYSCALLS.getStr(path);
			path = SYSCALLS.calculateAt(dirfd, path);
			if (!flags) FS.unlink(path);
			else if (flags === 512) FS.rmdir(path);
			else return -28;
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	var __abort_js = () => abort("");
	var INT53_MAX = 9007199254740992;
	var INT53_MIN = -9007199254740992;
	var bigintToI53Checked = (num) => num < INT53_MIN || num > INT53_MAX ? NaN : Number(num);
	function __gmtime_js(time, tmPtr) {
		time = bigintToI53Checked(time);
		var date = /* @__PURE__ */ new Date(time * 1e3);
		HEAP32[tmPtr >> 2] = date.getUTCSeconds();
		HEAP32[tmPtr + 4 >> 2] = date.getUTCMinutes();
		HEAP32[tmPtr + 8 >> 2] = date.getUTCHours();
		HEAP32[tmPtr + 12 >> 2] = date.getUTCDate();
		HEAP32[tmPtr + 16 >> 2] = date.getUTCMonth();
		HEAP32[tmPtr + 20 >> 2] = date.getUTCFullYear() - 1900;
		HEAP32[tmPtr + 24 >> 2] = date.getUTCDay();
		var start = Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0, 0);
		var yday = (date.getTime() - start) / (1e3 * 60 * 60 * 24) | 0;
		HEAP32[tmPtr + 28 >> 2] = yday;
	}
	var isLeapYear = (year) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
	var MONTH_DAYS_LEAP_CUMULATIVE = [
		0,
		31,
		60,
		91,
		121,
		152,
		182,
		213,
		244,
		274,
		305,
		335
	];
	var MONTH_DAYS_REGULAR_CUMULATIVE = [
		0,
		31,
		59,
		90,
		120,
		151,
		181,
		212,
		243,
		273,
		304,
		334
	];
	var ydayFromDate = (date) => {
		return (isLeapYear(date.getFullYear()) ? MONTH_DAYS_LEAP_CUMULATIVE : MONTH_DAYS_REGULAR_CUMULATIVE)[date.getMonth()] + date.getDate() - 1;
	};
	function __localtime_js(time, tmPtr) {
		time = bigintToI53Checked(time);
		var date = /* @__PURE__ */ new Date(time * 1e3);
		HEAP32[tmPtr >> 2] = date.getSeconds();
		HEAP32[tmPtr + 4 >> 2] = date.getMinutes();
		HEAP32[tmPtr + 8 >> 2] = date.getHours();
		HEAP32[tmPtr + 12 >> 2] = date.getDate();
		HEAP32[tmPtr + 16 >> 2] = date.getMonth();
		HEAP32[tmPtr + 20 >> 2] = date.getFullYear() - 1900;
		HEAP32[tmPtr + 24 >> 2] = date.getDay();
		var yday = ydayFromDate(date) | 0;
		HEAP32[tmPtr + 28 >> 2] = yday;
		HEAP32[tmPtr + 36 >> 2] = -(date.getTimezoneOffset() * 60);
		var start = new Date(date.getFullYear(), 0, 1);
		var summerOffset = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
		var winterOffset = start.getTimezoneOffset();
		var dst = (summerOffset != winterOffset && date.getTimezoneOffset() == Math.min(winterOffset, summerOffset)) | 0;
		HEAP32[tmPtr + 32 >> 2] = dst;
	}
	var __mktime_js = function(tmPtr) {
		var ret = (() => {
			var date = new Date(HEAP32[tmPtr + 20 >> 2] + 1900, HEAP32[tmPtr + 16 >> 2], HEAP32[tmPtr + 12 >> 2], HEAP32[tmPtr + 8 >> 2], HEAP32[tmPtr + 4 >> 2], HEAP32[tmPtr >> 2], 0);
			var dst = HEAP32[tmPtr + 32 >> 2];
			var guessedOffset = date.getTimezoneOffset();
			var start = new Date(date.getFullYear(), 0, 1);
			var summerOffset = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
			var winterOffset = start.getTimezoneOffset();
			var dstOffset = Math.min(winterOffset, summerOffset);
			if (dst < 0) HEAP32[tmPtr + 32 >> 2] = Number(summerOffset != winterOffset && dstOffset == guessedOffset);
			else if (dst > 0 != (dstOffset == guessedOffset)) {
				var trueOffset = dst > 0 ? dstOffset : Math.max(winterOffset, summerOffset);
				date.setTime(date.getTime() + (trueOffset - guessedOffset) * 6e4);
			}
			HEAP32[tmPtr + 24 >> 2] = date.getDay();
			var yday = ydayFromDate(date) | 0;
			HEAP32[tmPtr + 28 >> 2] = yday;
			HEAP32[tmPtr >> 2] = date.getSeconds();
			HEAP32[tmPtr + 4 >> 2] = date.getMinutes();
			HEAP32[tmPtr + 8 >> 2] = date.getHours();
			HEAP32[tmPtr + 12 >> 2] = date.getDate();
			HEAP32[tmPtr + 16 >> 2] = date.getMonth();
			HEAP32[tmPtr + 20 >> 2] = date.getYear();
			var timeMs = date.getTime();
			if (isNaN(timeMs)) return -1;
			return timeMs / 1e3;
		})();
		return BigInt(ret);
	};
	function __mmap_js(len, prot, flags, fd, offset, allocated, addr) {
		offset = bigintToI53Checked(offset);
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			var res = FS.mmap(stream, len, offset, prot, flags);
			var ptr = res.ptr;
			HEAP32[allocated >> 2] = res.allocated;
			HEAPU32[addr >> 2] = ptr;
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	function __munmap_js(addr, len, prot, flags, fd, offset) {
		offset = bigintToI53Checked(offset);
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			if (prot & 2) SYSCALLS.doMsync(addr, stream, len, flags, offset);
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return -e.errno;
		}
	}
	var __tzset_js = (timezone, daylight, std_name, dst_name) => {
		var currentYear = (/* @__PURE__ */ new Date()).getFullYear();
		var winter = new Date(currentYear, 0, 1);
		var summer = new Date(currentYear, 6, 1);
		var winterOffset = winter.getTimezoneOffset();
		var summerOffset = summer.getTimezoneOffset();
		var stdTimezoneOffset = Math.max(winterOffset, summerOffset);
		HEAPU32[timezone >> 2] = stdTimezoneOffset * 60;
		HEAP32[daylight >> 2] = Number(winterOffset != summerOffset);
		var extractZone = (timezoneOffset) => {
			var sign = timezoneOffset >= 0 ? "-" : "+";
			var absOffset = Math.abs(timezoneOffset);
			return `UTC${sign}${String(Math.floor(absOffset / 60)).padStart(2, "0")}${String(absOffset % 60).padStart(2, "0")}`;
		};
		var winterName = extractZone(winterOffset);
		var summerName = extractZone(summerOffset);
		if (summerOffset < winterOffset) {
			stringToUTF8(winterName, std_name, 17);
			stringToUTF8(summerName, dst_name, 17);
		} else {
			stringToUTF8(winterName, dst_name, 17);
			stringToUTF8(summerName, std_name, 17);
		}
	};
	var _emscripten_get_now = () => performance.now();
	var _emscripten_date_now = () => Date.now();
	var nowIsMonotonic = 1;
	var checkWasiClock = (clock_id) => clock_id >= 0 && clock_id <= 3;
	function _clock_time_get(clk_id, ignored_precision, ptime) {
		ignored_precision = bigintToI53Checked(ignored_precision);
		if (!checkWasiClock(clk_id)) return 28;
		var now;
		if (clk_id === 0) now = _emscripten_date_now();
		else if (nowIsMonotonic) now = _emscripten_get_now();
		else return 52;
		var nsec = Math.round(now * 1e3 * 1e3);
		HEAP64[ptime >> 3] = BigInt(nsec);
		return 0;
	}
	var readEmAsmArgsArray = [];
	var readEmAsmArgs = (sigPtr, buf) => {
		readEmAsmArgsArray.length = 0;
		var ch;
		while (ch = HEAPU8[sigPtr++]) {
			var wide = ch != 105;
			wide &= ch != 112;
			buf += wide && buf % 8 ? 4 : 0;
			readEmAsmArgsArray.push(ch == 112 ? HEAPU32[buf >> 2] : ch == 106 ? HEAP64[buf >> 3] : ch == 105 ? HEAP32[buf >> 2] : HEAPF64[buf >> 3]);
			buf += wide ? 8 : 4;
		}
		return readEmAsmArgsArray;
	};
	var runEmAsmFunction = (code, sigPtr, argbuf) => {
		var args = readEmAsmArgs(sigPtr, argbuf);
		return ASM_CONSTS[code](...args);
	};
	var _emscripten_asm_const_int = (code, sigPtr, argbuf) => runEmAsmFunction(code, sigPtr, argbuf);
	var _emscripten_errn = (str, len) => err(UTF8ToString(str, len));
	var getHeapMax = () => 2147483648;
	var _emscripten_get_heap_max = () => getHeapMax();
	var UNWIND_CACHE = {};
	var stringToNewUTF8 = (str) => {
		var size = lengthBytesUTF8(str) + 1;
		var ret = _malloc(size);
		if (ret) stringToUTF8(str, ret, size);
		return ret;
	};
	var convertFrameToPC = (frame) => {
		var match;
		if (match = /\bwasm-function\[\d+\]:(0x[0-9a-f]+)/.exec(frame)) return +match[1];
		else if (match = /:(\d+):\d+(?:\)|$)/.exec(frame)) return 2147483648 | +match[1];
		return 0;
	};
	var saveInUnwindCache = (callstack) => {
		for (var line of callstack) {
			var pc = convertFrameToPC(line);
			if (pc) UNWIND_CACHE[pc] = line;
		}
	};
	var jsStackTrace = () => (/* @__PURE__ */ new Error()).stack.toString();
	var _emscripten_stack_snapshot = () => {
		var callstack = jsStackTrace().split("\n");
		if (callstack[0] == "Error") callstack.shift();
		saveInUnwindCache(callstack);
		UNWIND_CACHE.last_addr = convertFrameToPC(callstack[3]);
		UNWIND_CACHE.last_stack = callstack;
		return UNWIND_CACHE.last_addr;
	};
	var _emscripten_pc_get_function = (pc) => {
		var frame = UNWIND_CACHE[pc];
		if (!frame) return 0;
		var name;
		var match;
		if (match = /^\s+at .*\.wasm\.(.*) \(.*\)$/.exec(frame)) name = match[1];
		else if (match = /^\s+at (.*) \(.*\)$/.exec(frame)) name = match[1];
		else if (match = /^(.+?)@/.exec(frame)) name = match[1];
		else return 0;
		_free(_emscripten_pc_get_function.ret ?? 0);
		_emscripten_pc_get_function.ret = stringToNewUTF8(name);
		return _emscripten_pc_get_function.ret;
	};
	var growMemory = (size) => {
		var pages = (size - wasmMemory.buffer.byteLength + 65535) / 65536 | 0;
		try {
			wasmMemory.grow(pages);
			updateMemoryViews();
			return 1;
		} catch (e) {}
	};
	var _emscripten_resize_heap = (requestedSize) => {
		var oldSize = HEAPU8.length;
		requestedSize >>>= 0;
		var maxHeapSize = getHeapMax();
		if (requestedSize > maxHeapSize) return false;
		for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
			var overGrownHeapSize = oldSize * (1 + .2 / cutDown);
			overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
			if (growMemory(Math.min(maxHeapSize, alignMemory(Math.max(requestedSize, overGrownHeapSize), 65536)))) return true;
		}
		return false;
	};
	var _emscripten_stack_unwind_buffer = (addr, buffer, count) => {
		var stack;
		if (UNWIND_CACHE.last_addr == addr) stack = UNWIND_CACHE.last_stack;
		else {
			stack = jsStackTrace().split("\n");
			if (stack[0] == "Error") stack.shift();
			saveInUnwindCache(stack);
		}
		var offset = 3;
		while (stack[offset] && convertFrameToPC(stack[offset]) != addr) ++offset;
		for (var i = 0; i < count && stack[i + offset]; ++i) HEAP32[buffer + i * 4 >> 2] = convertFrameToPC(stack[i + offset]);
		return i;
	};
	var ENV = {};
	var getExecutableName = () => thisProgram || "./this.program";
	var getEnvStrings = () => {
		if (!getEnvStrings.strings) {
			var env = {
				USER: "web_user",
				LOGNAME: "web_user",
				PATH: "/",
				PWD: "/",
				HOME: "/home/web_user",
				LANG: (globalThis.navigator?.language ?? "C").replace("-", "_") + ".UTF-8",
				_: getExecutableName()
			};
			for (var x in ENV) if (ENV[x] === void 0) delete env[x];
			else env[x] = ENV[x];
			var strings = [];
			for (var x in env) strings.push(`${x}=${env[x]}`);
			getEnvStrings.strings = strings;
		}
		return getEnvStrings.strings;
	};
	var _environ_get = (__environ, environ_buf) => {
		var bufSize = 0;
		var envp = 0;
		for (var string of getEnvStrings()) {
			var ptr = environ_buf + bufSize;
			HEAPU32[__environ + envp >> 2] = ptr;
			bufSize += stringToUTF8(string, ptr, Infinity) + 1;
			envp += 4;
		}
		return 0;
	};
	var _environ_sizes_get = (penviron_count, penviron_buf_size) => {
		var strings = getEnvStrings();
		HEAPU32[penviron_count >> 2] = strings.length;
		var bufSize = 0;
		for (var string of strings) bufSize += lengthBytesUTF8(string) + 1;
		HEAPU32[penviron_buf_size >> 2] = bufSize;
		return 0;
	};
	var runtimeKeepaliveCounter = 0;
	var keepRuntimeAlive = () => noExitRuntime || runtimeKeepaliveCounter > 0;
	var _proc_exit = (code) => {
		if (!keepRuntimeAlive()) {
			Module$1["onExit"]?.(code);
			ABORT = true;
		}
		quit_(code, new ExitStatus(code));
	};
	var exitJS = (status, implicit) => {
		_proc_exit(status);
	};
	var _exit = exitJS;
	function _fd_close(fd) {
		try {
			var stream = SYSCALLS.getStreamFromFD(fd);
			FS.close(stream);
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return e.errno;
		}
	}
	var doReadv = (stream, iov, iovcnt, offset) => {
		var ret = 0;
		for (var i = 0; i < iovcnt; i++) {
			var ptr = HEAPU32[iov >> 2];
			var len = HEAPU32[iov + 4 >> 2];
			iov += 8;
			var curr = FS.read(stream, HEAP8, ptr, len, offset);
			if (curr < 0) return -1;
			ret += curr;
			if (curr < len) break;
			if (typeof offset != "undefined") offset += curr;
		}
		return ret;
	};
	function _fd_read(fd, iov, iovcnt, pnum) {
		try {
			var num = doReadv(SYSCALLS.getStreamFromFD(fd), iov, iovcnt);
			HEAPU32[pnum >> 2] = num;
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return e.errno;
		}
	}
	function _fd_seek(fd, offset, whence, newOffset) {
		offset = bigintToI53Checked(offset);
		try {
			if (isNaN(offset)) return 61;
			var stream = SYSCALLS.getStreamFromFD(fd);
			FS.llseek(stream, offset, whence);
			HEAP64[newOffset >> 3] = BigInt(stream.position);
			if (stream.getdents && offset === 0 && whence === 0) stream.getdents = null;
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return e.errno;
		}
	}
	var doWritev = (stream, iov, iovcnt, offset) => {
		var ret = 0;
		for (var i = 0; i < iovcnt; i++) {
			var ptr = HEAPU32[iov >> 2];
			var len = HEAPU32[iov + 4 >> 2];
			iov += 8;
			var curr = FS.write(stream, HEAP8, ptr, len, offset);
			if (curr < 0) return -1;
			ret += curr;
			if (curr < len) break;
			if (typeof offset != "undefined") offset += curr;
		}
		return ret;
	};
	function _fd_write(fd, iov, iovcnt, pnum) {
		try {
			var num = doWritev(SYSCALLS.getStreamFromFD(fd), iov, iovcnt);
			HEAPU32[pnum >> 2] = num;
			return 0;
		} catch (e) {
			if (typeof FS == "undefined" || !(e.name === "ErrnoError")) throw e;
			return e.errno;
		}
	}
	var FS_createPath = (...args) => FS.createPath(...args);
	var FS_unlink = (...args) => FS.unlink(...args);
	var FS_createLazyFile = (...args) => FS.createLazyFile(...args);
	var FS_createDevice = (...args) => FS.createDevice(...args);
	FS.createPreloadedFile = FS_createPreloadedFile;
	FS.preloadFile = FS_preloadFile;
	FS.staticInit();
	if (Module$1["noExitRuntime"]) noExitRuntime = Module$1["noExitRuntime"];
	if (Module$1["preloadPlugins"]) preloadPlugins = Module$1["preloadPlugins"];
	if (Module$1["print"]) out = Module$1["print"];
	if (Module$1["printErr"]) err = Module$1["printErr"];
	if (Module$1["wasmBinary"]) wasmBinary = Module$1["wasmBinary"];
	if (Module$1["arguments"]) Module$1["arguments"];
	if (Module$1["thisProgram"]) thisProgram = Module$1["thisProgram"];
	if (Module$1["preInit"]) {
		if (typeof Module$1["preInit"] == "function") Module$1["preInit"] = [Module$1["preInit"]];
		while (Module$1["preInit"].length > 0) Module$1["preInit"].shift()();
	}
	Module$1["addRunDependency"] = addRunDependency;
	Module$1["removeRunDependency"] = removeRunDependency;
	Module$1["UTF8ToString"] = UTF8ToString;
	Module$1["stringToUTF8"] = stringToUTF8;
	Module$1["lengthBytesUTF8"] = lengthBytesUTF8;
	Module$1["FS_preloadFile"] = FS_preloadFile;
	Module$1["FS_unlink"] = FS_unlink;
	Module$1["FS_createPath"] = FS_createPath;
	Module$1["FS_createDevice"] = FS_createDevice;
	Module$1["FS"] = FS;
	Module$1["FS_createDataFile"] = FS_createDataFile;
	Module$1["FS_createLazyFile"] = FS_createLazyFile;
	var ASM_CONSTS = {
		1119608: () => typeof wasmOffsetConverter !== "undefined",
		1119665: ($0, $1, $2, $3, $4) => {
			if (typeof Module$1 == "undefined" || !Module$1.MountedFiles) return 1;
			let fileName = UTF8ToString(Number($0 >>> 0));
			if (fileName.startsWith("./")) fileName = fileName.substring(2);
			const fileData = Module$1.MountedFiles.get(fileName);
			if (!fileData) return 2;
			const offset = Number($1 >>> 0);
			const length = Number($2 >>> 0);
			const dataIdOrBuffer = Number($3 >>> 0);
			const loadType = $4;
			if (offset + length > fileData.byteLength) return 3;
			try {
				const data = fileData.subarray(offset, offset + length);
				switch (loadType) {
					case 0:
						HEAPU8.set(data, dataIdOrBuffer);
						break;
					case 1:
						if (Module$1.webgpuUploadExternalBuffer) Module$1.webgpuUploadExternalBuffer(dataIdOrBuffer, data);
						else Module$1.jsepUploadExternalBuffer(dataIdOrBuffer, data);
						break;
					default: return 4;
				}
				return 0;
			} catch {
				return 4;
			}
		}
	};
	function HaveOffsetConverter() {
		return typeof wasmOffsetConverter !== "undefined";
	}
	var _free, _malloc, _emscripten_builtin_memalign, wasmMemory;
	function assignWasmExports(wasmExports$1) {
		Module$1["_CopyHeap"] = wasmExports$1["Q"];
		Module$1["_SherpawCreateKeywordSpotter"] = wasmExports$1["R"];
		Module$1["_SherpawKeywordResultKeyword"] = wasmExports$1["S"];
		Module$1["_SherpawKeywordResultCount"] = wasmExports$1["T"];
		Module$1["_SherpawKeywordResultToken"] = wasmExports$1["U"];
		Module$1["_SherpawKeywordResultTimestamp"] = wasmExports$1["V"];
		Module$1["_SherpawKeywordResultStartTime"] = wasmExports$1["W"];
		Module$1["_SherpaOnnxDestroyOnlineStream"] = wasmExports$1["X"];
		Module$1["_SherpaOnnxOnlineStreamAcceptWaveform"] = wasmExports$1["Y"];
		Module$1["_SherpaOnnxDestroyKeywordSpotter"] = wasmExports$1["Z"];
		Module$1["_SherpaOnnxCreateKeywordStream"] = wasmExports$1["_"];
		Module$1["_SherpaOnnxIsKeywordStreamReady"] = wasmExports$1["$"];
		Module$1["_SherpaOnnxDecodeKeywordStream"] = wasmExports$1["aa"];
		Module$1["_SherpaOnnxResetKeywordStream"] = wasmExports$1["ba"];
		Module$1["_SherpaOnnxGetKeywordResult"] = wasmExports$1["ca"];
		Module$1["_SherpaOnnxDestroyKeywordResult"] = wasmExports$1["da"];
		_free = Module$1["_free"] = wasmExports$1["ea"];
		_malloc = Module$1["_malloc"] = wasmExports$1["fa"];
		_emscripten_builtin_memalign = wasmExports$1["ga"];
		wasmMemory = wasmExports$1["O"];
		wasmExports$1["__indirect_function_table"];
	}
	var wasmImports = {
		n: HaveOffsetConverter,
		a: ___cxa_throw,
		b: ___syscall_fcntl64,
		J: ___syscall_fstat64,
		u: ___syscall_getcwd,
		v: ___syscall_getdents64,
		K: ___syscall_ioctl,
		G: ___syscall_lstat64,
		C: ___syscall_mkdirat,
		H: ___syscall_newfstatat,
		j: ___syscall_openat,
		t: ___syscall_readlinkat,
		r: ___syscall_rmdir,
		I: ___syscall_stat64,
		s: ___syscall_unlinkat,
		N: __abort_js,
		y: __gmtime_js,
		A: __localtime_js,
		B: __mktime_js,
		w: __mmap_js,
		x: __munmap_js,
		l: __tzset_js,
		M: _clock_time_get,
		g: _emscripten_asm_const_int,
		L: _emscripten_date_now,
		h: _emscripten_errn,
		q: _emscripten_get_heap_max,
		c: _emscripten_get_now,
		m: _emscripten_pc_get_function,
		p: _emscripten_resize_heap,
		z: _emscripten_stack_snapshot,
		o: _emscripten_stack_unwind_buffer,
		E: _environ_get,
		F: _environ_sizes_get,
		f: _exit,
		d: _fd_close,
		i: _fd_read,
		D: _fd_seek,
		e: _fd_write,
		k: _proc_exit
	};
	function run() {
		if (runDependencies > 0) {
			dependenciesFulfilled = run;
			return;
		}
		preRun();
		if (runDependencies > 0) {
			dependenciesFulfilled = run;
			return;
		}
		function doRun() {
			Module$1["calledRun"] = true;
			if (ABORT) return;
			initRuntime();
			readyPromiseResolve?.(Module$1);
			Module$1["onRuntimeInitialized"]?.();
			postRun();
		}
		if (Module$1["setStatus"]) {
			Module$1["setStatus"]("Running...");
			setTimeout(() => {
				setTimeout(() => Module$1["setStatus"](""), 1);
				doRun();
			}, 1);
		} else doRun();
	}
	var wasmExports = await createWasm();
	run();
	if (runtimeInitialized) moduleRtn = Module$1;
	else moduleRtn = new Promise((resolve, reject) => {
		readyPromiseResolve = resolve;
		readyPromiseReject = reject;
	});
	return moduleRtn;
}

// On-device pronunciation adaptation for the selected incantation. Two
// examples, no upload, no audio storage. Only short spectral contours survive
// until the microphone worker is stopped. Not a speaker identity model.
const fitSize=512,fitBands=26,fitDim=13;
const fitWindow=Float32Array.from({length:400},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/399));
const fitBins=Float32Array.from({length:fitBands+2},(_,i)=>
  700*(Math.exp(Math.log(1+95/700)+i*Math.log((700+6500)/(700+95))/(fitBands+1))-1)*fitSize/16000);
const fitCos=Float32Array.from({length:fitBands*fitDim},(_,i)=>Math.cos(Math.PI*(i%fitBands+.5)*(1+Math.floor(i/fitBands))/fitBands));
function fitFFT(re,im){
  for(let j=0,i=1;i<fitSize;i++){
    let k=fitSize>>1;
    while(j&k){j^=k;k>>=1}j|=k;
    if(i<j){const t=re[i];re[i]=re[j];re[j]=t}
  }
  for(let n=2;n<=fitSize;n*=2){
    const theta=-2*Math.PI/n,wr=Math.cos(theta),wi=Math.sin(theta);
    for(let i=0;i<fitSize;i+=n){
      let c=1,d=0;
      for(let j=i;j<i+n/2;j++){
        const b=j+n/2,m=c*re[b]-d*im[b],r=c*im[b]+d*re[b];
        re[b]=re[j]-m;im[b]=im[j]-r;re[j]+=m;im[j]+=r;
        const f=c*wr-d*wi;d=c*wi+d*wr;c=f;
      }
    }
  }
  for(let j=0;j<fitSize/2;j++)re[j]=re[j]*re[j]+im[j]*im[j];
}
function speechShape(pcm){
  const bands=new Float32Array(fitBands),items=[],re=new Float32Array(fitSize),im=new Float32Array(fitSize);
  const levels=[];let maxLevel=0;
  for(let i=0;i+400<pcm.length;i+=240){
    let energy=0;
    for(let j=0;j<400;j++){const v=pcm[i+j];energy+=v*v}
    levels.push(energy);maxLevel=Math.max(maxLevel,energy);
  }
  if(!levels.length||maxLevel<.002)return null;
  const limit=maxLevel*.0024;
  let lo=0,hi=levels.length-1;
  while(levels[lo]<limit)lo++;
  while(levels[hi]<limit)hi--;
  if(hi-lo<13||hi-lo>229)return null;
  for(let n=lo;n<=hi;n++){
    const i=n*240;im.fill(0);re.fill(0);
    for(let j=0;j<400;j++)re[j]=fitWindow[j]*(pcm[i+j]-.961*(pcm[i+j-1]||0));
    fitFFT(re,im);
    for(let j=0;j<fitBands;j++){
      const left=fitBins[j],mid=fitBins[j+1],right=fitBins[j+2];let sum=0;
      for(let k=Math.ceil(left);k<right;k++)sum+=re[k]*(k<mid?(k-left)/(mid-left):(right-k)/(right-mid));
      bands[j]=Math.log(1e-9+sum/(right-left));
    }
    const row=new Float32Array(fitDim+1);
    for(let j=0;j<fitDim;j++){
      let x=0;
      for(let k=0;k<fitBands;k++)x+=bands[k]*fitCos[j*fitBands+k];
      row[j]=x*(1+.081*j);
    }
    row[fitDim]=Math.log(.001+levels[n]/maxLevel)*3.4;
    items.push(row);
  }
  const mean=new Float32Array(fitDim+1);
  for(const x of items)for(let j=0;j<=fitDim;j++)mean[j]+=x[j]/items.length;
  const feat=[];
  for(let i=0;i<items.length;i++){
    const v=new Float32Array((fitDim+1)*2);let sum=.0001;
    const row=t=>items[Math.max(0,Math.min(items.length-1,i+t))];
    for(let j=0;j<=fitDim;j++){
      const a=(row(-1)[j]+row(1)[j]+2*items[i][j])*.25-mean[j]*.84;
      const b=(row(2)[j]-row(-2)[j])*.32;
      v[j]=a;v[j+fitDim+1]=b;sum+=a*a+b*b;
    }
    const norm=1/Math.sqrt(sum);
    for(let j=0;j<v.length;j++)v[j]*=norm;
    feat.push(v);
  }
  return feat;
}
function speechDistance(a,b){
  if(!a||!b||a.length>b.length*1.79||b.length>a.length*1.79)return 1;
  const n=a.length,m=b.length;
  let last=new Float32Array(m+1),next=new Float32Array(m+1);last.fill(999);last[0]=0;
  const band=Math.max(8,m*.216);
  for(let i=1;i<=n;i++){
    next.fill(999);
    const x=a[i-1];
    for(let j=Math.max(1,Math.floor(i*m/n-band));j<=Math.min(m,Math.ceil(i*m/n+band));j++){
      let dot=0;
      const y=b[j-1];
      for(let k=0;k<x.length;k++)dot+=x[k]*y[k];
      const cost=1-dot;
      next[j]=Math.min(last[j-1]+cost*2,Math.min(next[j-1],last[j])+.096+cost);
    }
    const temp=last;last=next;next=temp;
  }
  return last[m]/(n+m);
}
class Pronunciation {
  constructor(rate,status){
    this.rate=rate;this.status=status;this.bank=new Map();this.label='';this.floor=.0018;
    this.training=null;this.ignore=0;this.scope=null;this.clear();
  }
  clear(){this.clip=[];this.pre=[];this.len=0;this.hush=0;this.started=false;this.peak=0}
  setScope(labels){
    // Body calls can name any move irrespective of the current hotbar.
    // Hand and wand incantations keep their single selected profile.
    this.scope=labels?new Set(labels):null;this.clear();
  }
  get matching(){
    if(!this.scope)return this.bank.has(this.label);
    for(const name of this.bank.keys())if(this.scope.has(name))return true;
    return false;
  }
  setLabel(label){
    if(label===this.label)return;
    this.label=label;
    if(this.training)this.cancel();
    this.clear();
  }
  begin(label){
    this.setLabel(label);this.clear();this.ignore=.28;
    this.training={label,example:null,seconds:0,misses:0};
    this.status({stage:'first',label});
  }
  cancel(){
    this.training=null;this.clear();this.status({stage:'cancel',label:this.label});
  }
  learn(shape,now){
    const t=this.training;
    if(!t)return null;
    const label=t.label;
    if(!shape||shape.length<19||shape.length>212){
      this.status({stage:'retry',take:t.example?2:1,label});this.ignore=.24;return null;
    }
    if(!t.example){
      t.example=shape;t.seconds=0;this.ignore=.27;this.status({stage:'second',label});return null;
    }
    const d=speechDistance(t.example,shape);
    if(d>.335){
      if(++t.misses>1){t.example=null;t.misses=0}
      t.seconds=0;this.ignore=.23;this.status({stage:'different',take:t.example?2:1,label});return null;
    }
    this.bank.set(label,{a:t.example,b:shape,max:Math.min(.30,Math.max(.20,d*1.16+.033))});
    this.training=null;this.ignore=.67;this.status({stage:'saved',label,at:now});return null;
  }
  identify(shape){
    if(!shape)return null;
    let best=1,runner=1,word=null;
    for(const [name,profile] of this.bank){
      if(this.scope?!this.scope.has(name):name!==this.label)continue;
      const x=speechDistance(profile.a,shape),y=speechDistance(profile.b,shape);
      const score=.59*Math.min(x,y)+.41*Math.max(x,y);
      if(score>=best){runner=Math.min(runner,score);continue}
      runner=best;best=score;
      word=score<profile.max&&Math.max(x,y)<profile.max+.064?name:null;
    }
    // Two lessons can have the same opening or even the same recording.
    // Defer ambiguous matches to the ordinary vocabulary and movement.
    return runner-best>.026?word:null;
  }
  match(shape){return !!this.identify(shape)}
  process(pcm,energy,now){
    if(!this.training&&!this.matching)return null;
    const duration=pcm.length/this.rate;
    if(this.training&&(this.training.seconds+=duration)>13){
      this.training=null;this.clear();this.status({stage:'timeout',label:this.label});return null;
    }
    if(this.ignore>0){this.ignore-=duration;return null}
    const rms=Math.sqrt(energy/Math.max(pcm.length,1));
    const min=Math.max(.0031,this.floor*(this.started?1.82:2.65));
    if(!this.started&&rms<min)this.floor=Math.max(.00032,this.floor*.956+.044*rms);
    const sample=this.rate===16000?pcm.slice():Float32Array.from({length:Math.round(duration*16000)},(_,i)=>pcm[Math.floor(i*this.rate/16000)]||0);
    if(!this.started){
      if(rms<min){
        this.pre.push(sample);if(this.pre.length>4)this.pre.shift();return null;
      }
      this.started=true;this.clip=this.pre;
    }
    this.clip.push(sample);this.len+=duration;this.peak=Math.max(this.peak,rms);
    this.hush=rms<Math.max(min,this.peak*.055)?this.hush+duration:0;
    if(this.hush<.215&&this.len<3.6)return null;
    const utterance=new Float32Array(this.clip.reduce((a,c)=>a+c.length,0));let at=0;
    for(const a of this.clip){utterance.set(a,at);at+=a.length}
    const good=this.len-this.hush>=.219&&this.len<3.6;
    this.clear();
    if(!good)return null;
    const seq=speechShape(utterance);
    if(this.training)return this.learn(seq,now);
    return this.identify(seq);
  }
}

// An in-session second opinion for a repeated wand command. A phrase can
// enter the reference set only through a full keyword hit. No game state,
// camera input or manual spell selection is used to predict the next word.

class WandRepeats{
  constructor(rate){
    this.rate=rate;this.chunk=Math.round(rate*.02);
    this.buffer=new Float32Array(this.chunk);this.reset();
  }
  reset(){this.words=new Map();this.clear()}
  clear(){
    this.fill=0;this.tail=[];this.recent=[];this.awaiting=[];this.next=null;
    this.quiet=0;
  }
  observe(label,lang,now){
    // The recognizer may deliver its word just before the end of the
    // vowel, or after a stretch of silence at a decoder stride boundary.
    this.next=null;
    const end=this.recent.findLast(v=>now-v.end<.63&&!v.used);
    if(end)this.attach(end,label,lang);
    else this.awaiting.push({label,lang,time:now});
  }
  attach(clip,label,lang){
    clip.used=true;
    const key=lang+'/'+label;
    const keep=(this.words.get(key)||[]).filter(c=>clip.end-c.end<90);
    if(keep.some(c=>Math.abs(c.end-clip.end)<.72))return;
    keep.push({label,lang,shape:clip.shape,end:clip.end});
    this.words.set(key,keep.slice(-4));
  }
  match(clip){
    let best=1,runner=1,match=null;
    for(const items of this.words.values()){
      const bank=items.filter(c=>clip.end-c.end<90&&clip.end-c.end>1.03);
      if(bank.length<2)continue;
      const refs=bank.map(c=>speechDistance(c.shape,clip.shape)).sort((x,y)=>x-y);
      // Three independently decoded repetitions can tolerate slightly
      // more microphone distortion. Echo hits never enter this bank.
      const agree=refs.length>=3&&refs[0]<.35&&refs[1]<.37&&refs[2]<.46;
      if(!agree&&(refs[0]>.32||refs[1]>.391))continue;
      const score=.61*refs[0]+.39*refs[1]-(agree?.027:0);
      if(score<best){
        match={label:bank[0].label,lang:bank[0].lang,score};
        runner=best;best=score;
      }else runner=Math.min(runner,score);
    }
    return best<.32&&runner-best>.038?match:null;
  }
  segment(samples,now){
    let sum=0;
    for(let j=0;j<samples.length;j++)sum+=samples[j]*samples[j];
    const rms=Math.sqrt(sum/samples.length);
    const frame=samples.length===320?samples.slice():Float32Array.from({length:320},(_,j)=>samples[Math.floor(j*samples.length/320)]);
    const list=this.tail;
    list.push({rms,frame});if(list.length>102)list.shift();
    if(list.length<23)return;
    let peak=0;
    for(let i=Math.max(0,list.length-52);i<list.length;i++)peak=Math.max(peak,list[i].rms);
    const gate=Math.max(.003,peak*.193);
    this.quiet=rms<gate?this.quiet+1:0;
    if(this.quiet!==6||peak<.009)return;
    const stop=list.length-6;
    let start=stop,hush=0,spoken=0,loud=0;
    for(let i=stop-1;i>=0;i--){
      if(list[i].rms>=gate){start=i;hush=0;spoken++;loud=Math.max(loud,list[i].rms)}
      else if(++hush>=6)break;
    }
    if(stop-start<19||stop-start>95||spoken<14||loud<.009)return;
    const data=new Float32Array((stop-start)*320);
    for(let i=start;i<stop;i++)data.set(list[i].frame,320*(i-start));
    const shape=speechShape(data);if(!shape)return;
    const clip={end:now-.12,shape,used:false};
    this.recent.push(clip);
    const waiting=this.awaiting.findLast(c=>Math.abs(c.time-clip.end)<.45);
    if(waiting){this.attach(clip,waiting.label,waiting.lang);this.awaiting=[];return}
    const hit=this.match(clip);
    if(hit)this.next={...hit,at:now+.22};
  }
  push(pcm,now){
    this.recent=this.recent.filter(c=>now-c.end<.68);
    this.awaiting=this.awaiting.filter(c=>now-c.time<.6);
    for(const [k,v] of this.words)if(now-v.at(-1).end>=90)this.words.delete(k);
    for(let i=0;i<pcm.length;){
      const n=Math.min(pcm.length-i,this.chunk-this.fill);
      this.buffer.set(pcm.subarray(i,i+n),this.fill);i+=n;this.fill+=n;
      if(this.fill===this.chunk){
        this.segment(this.buffer,now-(pcm.length-i)/this.rate);this.fill=0;
      }
    }
    if(this.next&&now>=this.next.at){
      const hit=this.next;this.next=null;return hit;
    }
    return null;
  }
}

// Generated from English command spellings by tools/english-pack.py.
const englishFiles=[["/encoder.onnx",0,4807159],["/decoder.onnx",4807159,5085144],["/joiner.onnx",5085144,5248524],["/tokens.txt",5248524,5253530]];
const englishWords=[
 {
  "label": "阿瓦达索命",
  "phrases": [
   "▁A V AD A ▁K ED A V RA",
   "▁A V AD A ▁K AD A V RA",
   "▁A V AD A ▁K ED A B RA",
   "▁A V AD A ▁CA D A V RA",
   "▁A ▁VA D A ▁K ED A V RA",
   "▁A V AD A ▁K ED A VER A",
   "▁A V AD A ▁CA D A VER",
   "▁A V AD A ▁K AD A B RA",
   "▁A V AD A ▁K ED A V RA H"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "除你武器",
  "phrases": [
   "▁EX P EL LI AR M US",
   "▁EX P EL LI ▁A R M US",
   "▁EX P EL LI AR MA S",
   "▁EX P EL LI AR M IS",
   "▁EX P EL ▁THE ▁A R M ▁US",
   "▁EX P EL ▁THE ▁A R M IES",
   "▁EX P EL LI ▁A M US",
   "▁EX P EL ▁I ▁A R M ▁US"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "荧光闪烁",
  "phrases": [
   "▁ LU MO S",
   "▁ LU MO S ▁MA X IM A",
   "▁LO U ▁MO S",
   "▁LO OM ▁US"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "呼神护卫",
  "phrases": [
   "▁EX PE C T O ▁PA T RO N UM",
   "▁EX PE C T O ▁PA T RO N",
   "▁EX PE C T ▁A ▁PA T RO N UM",
   "▁EX PE C T O ▁PA T RO N A M"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "昏昏倒地",
  "phrases": [
   "▁ST U PE F Y",
   "▁ST U P IF Y",
   "▁ST U P ID ▁F Y"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "漂浮升空",
  "phrases": [
   "▁W ING ARD I UM ▁LE VI O S A",
   "▁W ING ARD I UM ▁LE VI ▁O S A",
   "▁W ING ARD I UM ▁LE VI O S ▁A H",
   "▁W ING ▁GU ARD IAN ▁LE VI O S A"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "统统石化",
  "phrases": [
   "▁P ET RI F IC US ▁TO T AL US",
   "▁P ET RI F IC US ▁TO T AL IS",
   "▁P ET RI F IC US ▁TO ▁TA LU S"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "盔甲护身",
  "phrases": [
   "▁PRO TE G O",
   "▁PRO ▁TA Y ▁GO",
   "▁PRO TE ▁GO"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "火焰熊熊",
  "phrases": [
   "▁IN CE N DI O",
   "▁IN C END IA",
   "▁IN ▁S END ▁E O"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "万弹齐发",
  "phrases": [
   "▁O PP U G N O",
   "▁O P U G N O",
   "▁O PP U G ▁NO"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "飞来飞去",
  "phrases": [
   "▁A C CI O",
   "▁A CI O",
   "▁A CK ▁E ▁O",
   "▁A K I O"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "清水如泉",
  "phrases": [
   "▁A G U A MENT I",
   "▁A G U A ▁ MENT I",
   "▁A QU A ▁ MENT I"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "爆裂魔法",
  "phrases": [
   "▁EX P LO S ION",
   "▁EX P LO S ION S",
   "▁EX P LO ▁S ION"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "龟派气功波",
  "phrases": [
   "▁K A ME HA ME HA",
   "▁K A ME ▁HA ME ▁HA",
   "▁K A ME HA ME ▁HA",
   "▁K A ME ▁HA ME ▁HA A"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "一刀修罗",
  "phrases": [
   "▁IT T O ▁S H UR A"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "世界·时停",
  "phrases": [
   "▁THE ▁WORLD",
   "▁ Z A ▁WA RU D O",
   "▁ Z A ▁ WARD O",
   "▁THE ▁WA RU D O",
   "▁ Z A ▁WORLD"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "誓约胜利之剑",
  "phrases": [
   "▁EX CA LI B UR",
   "▁EX ▁CA LI B UR",
   "▁EX CA LI BER",
   "▁EX ▁CA LI BER",
   "▁CA LI B UR",
   "▁CA LI BER"
  ],
  "threshold": 0.28,
  "score": 1.08
 },
 {
  "label": "超级赛亚人一",
  "phrases": [
   "▁SU PER ▁SA I Y AN ▁ONE",
   "▁SU PER ▁SA I Y AN ▁W ON"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "超级赛亚人二",
  "phrases": [
   "▁SU PER ▁SA I Y AN ▁TWO",
   "▁SU PER ▁SA I Y AN ▁TO"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "超级赛亚人三",
  "phrases": [
   "▁SU PER ▁SA I Y AN ▁THREE"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "超级赛亚人四",
  "phrases": [
   "▁SU PER ▁SA I Y AN ▁FOUR",
   "▁SU PER ▁SA I Y AN ▁FOR"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "自在极意功",
  "phrases": [
   "▁ UL T RA ▁IN S T IN C T"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "元气弹",
  "phrases": [
   "▁SP IR IT ▁BO M B"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "终极闪光",
  "phrases": [
   "▁F IN AL ▁F LA SH"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "伽力克炮",
  "phrases": [
   "▁GA LI CK ▁GU N",
   "▁G AL IC ▁GU N",
   "▁G AR LI C ▁GU N"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "气圆斩",
  "phrases": [
   "▁DE S T RU C T O ▁DIS C",
   "▁DE S T RU C T O ▁DIS K"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "魔贯光杀炮",
  "phrases": [
   "▁SP E CI AL ▁BE A M ▁CAN N ON"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "破坏",
  "phrases": [
   "▁HA K A I",
   "▁HA ▁K A I"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "瞬间移动",
  "phrases": [
   "▁IN S T ANT ▁TRA N S M IS S ION"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "超级赛亚人蓝",
  "phrases": [
   "▁SU PER ▁SA I Y AN ▁B LU E"
  ],
  "threshold": 0.16,
  "score": 1.57
 },
 {
  "label": "界王拳",
  "phrases": [
   "▁K A I O KE N",
   "▁K A I O ▁K EN"
  ],
  "threshold": 0.16,
  "score": 1.57
 }
];

// Pronunciation dictionary for constrained acoustic alignment. ':' lengthens
// a vowel, 'q' is gemination, and 'N' is the Japanese moraic nasal. Alternative
// readings cover short vowels, Mandarin accents and English spell calls.
const phoneBook=[
 ['hand','螺旋丸','r a s e N g a N'],['hand','天照','a m a t e r a s u','a m a t e r a s'],
 ['hand','千鸟','ch i d o r i'],['hand','麒麟','k i r i N'],['hand','神威','k a m u i'],
 ['hand','豪火球','k a t o N g o: k a ky u: n o j u ts u','g o: k a ky u: n o j u ts u','g o: k a ky u:'],
 ['hand','水龙弹','s u i t o N s u i ry u: d a N n o j u ts u','s u i ry u: d a N n o j u ts u','s u i ry u: d a N'],
 ['hand','土流壁','d o t o N d o ry u: h e k i','d o ry u: h e k i'],
 ['hand','螺旋手里剑','f u: t o N r a s e N sh u r i k e N','r a s e N sh u r i k e N'],
 ['hand','影分身','k a g e b u N sh i N n o j u ts u','k a g e b u N sh i N'],
 ['hand','爆裂魔法','e k u s u p u r o: j o N','e k s u p r o: j o N','e k s p u r o j o N','e k u s u p u r o: j o: N','e k s p u r o: sh o N'],
 ['hand','领域展开','ry o: i k i t e N k a i','r y o i k i t e N k a i','ry o i k i t e N k a i'],
 ['hand','无量空处','m u ry o: k u: sh o','m u ry o k u sh o','m u r i o k u: sh o','m u ry o: k u: sh o:','ry o: i k i t e N k a i m u ry o: k u: sh o','ry o i k i t e N k a i m u ry o k u sh o'],
 ['hand','伏魔御厨子','f u k u m a m i z u sh i','f u k u m a m i z u sh'],
 ['hand','盖棺铁围山','g a i k a N t e q ch i s e N','g a i k a N t e ch i s e N'],
 ['hand','虚式·茈','ky o sh i k i m u r a s a k i','ky o sh k i m u r a s a k i','m u r a s a k i'],
 ['hand','术式顺转·苍','j u ts u sh i k i j u N t e N a o','j u ts sh i k i j u N t e N a o'],
 ['hand','术式反转·赫','j u ts u sh i k i h a N t e N a k a','j u ts sh i k i h a N t e N a k a'],
 ['hand','黑闪','k o k u s e N','k o k s e N'],
 ['hand','斩击·解','z a N g e k i k a i'],
 ['hand','万象天引','b a N sh o: t e N i N'],['hand','神罗天征','sh i N r a t e N s e:','sh i N r a t e N s e i'],
 ['body','龟派气功波','k a m e h a m e h a:','k a m e h a m e h a','k a: m e: h a: m e: h a:'],
 ['body','一刀修罗','i q t o: sh u r a','i t o sh u r a'],
 ['body','世界·时停','z a w a: r u d o','z a w a r u d o','z a w a: r u d o:','z a w a r u t o','z a w a: r u d u o','t o k i y o t o m a r e'],
 ['body','誓约胜利之剑','e k u s u k a r i b a:','e k s u k a r i b a:','e k s k a r i b a','k a r i b a:','k a r i b a N','k a r i p a N','e k u s u k a r i b a N'],
 ['body','超级赛亚人一','s u: p a: s a i y a j i N','s u p a s a i y a j i N'],
 ['body','超级赛亚人二','s u: p a: s a i y a j i N ts u:','s u p a s a i y a j i N ts u'],
 ['body','超级赛亚人三','s u: p a: s a i y a j i N s u r i:','s u p a s a i y a j i N s u r i'],
 ['body','超级赛亚人四','s u: p a: s a i y a j i N f o:','s u p a s a i y a j i N f o'],
 ['body','自在极意功','m i g a q t e n o g o k u i','m i g a t e n o g o k u i'],
 ['body','元气弹','g e N k i d a m a'],['body','终极闪光','f a i n a r u f u r a q sh u','f a i n a r u f r a sh u'],
 ['body','伽力克炮','gy a r i q k u h o:','gy a r i k u h o'],['body','气圆斩','k i e N z a N'],
 ['body','魔贯光杀炮','m a k a N k o: s a q p o:','m a k a N k o s a p o'],
 ['body','破坏','h a k a i'],['body','瞬间移动','sh u N k a N i d o:'],
 ['body','超级赛亚人蓝','s u: p a: s a i y a j i N b u r u:'],['body','界王拳','k a i o: k e N','k a i o k e N'],
 ['wand','阿瓦达索命','a b a: d a k e d a: b u r a','a w a d a k e d a b r a','a b a d a k a d a b r a','a w a d a k e d a f u r a','a w a d a k a d a f r a','a b a: d a k e d a: b r a'],
 ['wand','除你武器','e k u s u p e r i a: m u s u','e k s p e r i a m a s','e k s p e r i a m u s','e k s p e r i a: m u s u'],
 ['wand','荧光闪烁','r u: m o s','r u m o s u'],['wand','呼神护卫','e k s p e k t o p a t r o n a m','e k u s u p e k u t o p a t o r o: n a m u'],
 ['wand','昏昏倒地','s u t u: p i f a i','s t u p e f a i'],['wand','漂浮升空','w i N g a: d i a m r e b i o: s a','w i N g a: d i a m u r e b i o: s a'],
 ['wand','统统石化','p e t r i f i k u s t o t a r u s'],['wand','盔甲护身','p u r o t e g o','p r o t e g o'],
 ['wand','火焰熊熊','i N s e N d i o'],['wand','万弹齐发','o p u g u n o','o p u n y o'],
 ['wand','飞来飞去','a k i o','a k sh i o'],['wand','清水如泉','a g u a m e N t i'],
];

// A small, closed-vocabulary acoustic decoder for Japanese calls. It consumes
// the unmodified 25-dimensional, 16-mixture monophone data from Julius
// grammar-kit. Scores are compared with a free-phone background and the best
// distinct competing command. No transcript, speaker model or network service.
const jpBanks=24,jpDim=25;
const jpFilter=Array.from({length:256},(_,i)=>{
 const f=Math.log(1+i*16000/512/700)/Math.log(1+8000/700)*(jpBanks+1);
 return [Math.floor(f)-1,f-Math.floor(f)];
});
const jpDct=Array.from({length:12},(_,j)=>Float32Array.from({length:jpBanks},(_,k)=>
 Math.sqrt(2/jpBanks)*(1+11*Math.sin(Math.PI*(j+1)/22))*Math.cos(Math.PI*(k+.5)*(j+1)/jpBanks)));

function japaneseModel(bytes){
 if(bytes.length!==464396||bytes[0]!==74||bytes[117]!==9||bytes[118]!==198)throw Error('日语声学模型不完整');
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let off=124;
 const u=()=>{const n=data.getUint32(off);off+=4;return n};
 const sh=()=>{const n=data.getUint16(off);off+=2;return n};
 const f=()=>{const n=data.getFloat32(off);off+=4;return n};
 const str=()=>{let s='';while(bytes[off]&&off<bytes.length)s+=String.fromCharCode(bytes[off++]);off++;return s};
 const take=(n,read)=>Array.from({length:n},read);
 const trans=take(u(),()=>{str();const n=sh();return take(n*n,f)});
 const variances=take(u(),()=>{str();return take(sh(),f)});
 const densities=take(u(),()=>{str();const m=take(sh(),f);return {m,v:variances[u()],g:f()}});
 const states=take(u(),()=>{
   str();const n=sh(),ids=take(n,u),weights=take(n,f);
   const values=new Float32Array(n*(jpDim*2+1));
   let p=0;
   for(let i=0;i<n;i++){
     const {g,m,v}=densities[ids[i]];
     values[p++]=weights[i]-.5*g;
     for(let j=0;j<jpDim;j++){values[p++]=m[j];values[p++]=-.5/v[j]}
   }
   return values;
 });
 const phones={};
 for(let i=0,n=u();i<n;i++){
   const name=str(),len=sh(),ids=take(len,u),matrix=trans[u()];
   phones[name]=ids.slice(1,-1).map((k,i)=>({k,
     stay:matrix[(i+1)*len+i+1]*Math.LN10,go:matrix[(i+1)*len+i+2]*Math.LN10}));
 }
 if(off!==bytes.length||!phones.a||states.length!==129)throw Error('无法读取日语音素');
 return {phones,states};
}
function jpFeatures(pcm){
 const re=new Float32Array(512),im=new Float32Array(512),v=new Float32Array(jpBanks);
 const seq=[],mean=new Float32Array(12),energy=[];
 let highest=0;
 for(let n=0;n+400<=pcm.length;n+=160){
   let e=0;for(let j=0;j<400;j++){const x=pcm[n+j];e+=x*x}
   energy.push(e);highest=Math.max(e,highest);
 }
 if(!energy.length||highest<.0018)return [];
 let begin=energy.findIndex(x=>x>highest*.0024),end=energy.findLastIndex(x=>x>highest*.0024);
 begin=Math.max(0,begin-4);end=Math.min(energy.length-1,end+5);
 if(end-begin<19||end-begin>420)return [];
 for(let i=begin;i<=end;i++){
   const origin=i*160;let e=0;im.fill(0);re.fill(0);
   for(let j=0;j<400;j++){
     const x=32768*(pcm[origin+j]-.97*pcm[origin+Math.max(0,j-1)])*fitWindow[j];
     re[j]=x;e+=x*x;
   }
   fitFFT(re,im);v.fill(0);
   for(let k=1;k<256;k++){
     const [j,t]=jpFilter[k],amp=Math.sqrt(re[k]);
     if(j>=0&&j<jpBanks)v[j]+=amp*(1-t);
     if(j+1<jpBanks)v[j+1]+=amp*t;
   }
   for(let j=0;j<jpBanks;j++)v[j]=Math.log(Math.max(1,v[j]));
   const row=new Float32Array(13);
   for(let j=0;j<12;j++){
     let sum=0;for(let k=0;k<jpBanks;k++)sum+=v[k]*jpDct[j][k];
     mean[j]+=sum;row[j]=sum;
   }
   row[12]=Math.log(e+1);
   seq.push(row);
 }
 const length=seq.length;
 return seq.map((row,i)=>{
   const v=new Float32Array(jpDim);
   const a=seq[Math.max(0,i-2)],b=seq[Math.max(0,i-1)],c=seq[Math.min(length-1,i+1)],d=seq[Math.min(length-1,i+2)];
   for(let j=0;j<12;j++)v[j]=row[j]-mean[j]/length;
   for(let j=0;j<13;j++)v[12+j]=(2*(d[j]-a[j])+c[j]-b[j])*.1;
   return v;
 });
}
function jpScoreFrame(x,states){
 const scores=new Float32Array(states.length);let best=-Infinity;
 for(let i=0;i<states.length;i++){
   const state=states[i];
   let high=-Infinity,sum=0;
   for(let p=0;p<state.length;){
     let y=state[p++];
     for(let j=0;j<jpDim;j++){
       const d=x[j]-state[p++];y+=d*d*state[p++];
     }
     if(y>high){sum=1+sum*Math.exp(high-y);high=y}
     else if(y>high-12)sum+=Math.exp(y-high);
   }
   scores[i]=high+Math.log(sum);best=Math.max(best,scores[i]);
 }
 for(let i=0;i<scores.length;i++)scores[i]=Math.max(-33,scores[i]-best);
 return scores;
}

// Constrained Viterbi. Every emitting state is visited. Silence is optional
// at the boundaries, cannot substitute for a word, and cannot stretch a
// single syllable to cover an arbitrarily long utterance.
function jpAlign(seq,path,sil){
 const n=path.length;
 if(!n||n>seq.length||seq.length>n*7.6)return -Infinity;
 const v=new Float64Array(n+1);v.fill(-1e8);v[0]=0;
 const low=seq.length-1;
 let tail=-1e9;
 for(let t=0;t<seq.length;t++){
   const x=seq[t],quiet=Math.max(...sil.map(i=>x[i]))-.54;
   tail+=quiet;
   for(let j=Math.min(t+1,n);j>=Math.max(1,n-seq.length+t+1);j--){
     const a=path[j-1];
     const from=v[j-1]+(j===1?0:path[j-2].go);
     v[j]=Math.max(from,v[j]+a.stay)+x[a.k];
   }
   if(t>low-17)tail=Math.max(tail,v[n]+path[n-1].go);
   v[0]=t<16?v[0]+quiet:-1e8;
 }
 return tail/seq.length;
}
class CallDecoder{
 constructor(bytes){
   const model=japaneseModel(bytes);this.model=model;
   this.sil=['silB','silE','sp'].flatMap(n=>model.phones[n]).map(s=>s.k);
   this.rules=phoneBook.map(([mode,label,...pronunciations])=>({mode,label,paths:pronunciations.map(s=>{
     const states=s.split(' ').flatMap(p=>model.phones[p]);
     if(states.some(x=>!x))throw Error('无效音素 '+s);
     return states;
   })}));
 }
 rank(samples,mode){
   const feat=jpFeatures(samples);
   if(feat.length<21)return null;
   const seq=feat.map(x=>jpScoreFrame(x,this.model.states));
   const list=[];
   for(const rule of this.rules){
     if(mode!==rule.mode)continue;
     let score=-Infinity,n=0;
     for(const p of rule.paths){
       const cost=jpAlign(seq,p,this.sil);
       if(cost>score){score=cost;n=p.length/3}
     }
     if(Number.isFinite(score))list.push({label:rule.label,score,n});
   }
   list.sort((a,b)=>b.score-a.score);
   return {frames:feat.length,list,margin:!list.length?0:list[0].score-(list[1]?.score??-20)};
 }
}
// One utterance at a time. The buffer has a bounded lifetime and is always
// cleared on input switches, training, pause, or loss of microphone access.
class AcousticCalls{
 constructor(bytes,rate,deliver){
   this.decoder=new CallDecoder(bytes);this.rate=rate;this.deliver=deliver;
   this.floor=.00145;this.reset();
 }
 reset(){this.pre=[];this.frames=[];this.duration=0;this.hush=0;this.peak=0}
 push(pcm,energy,mode,language,hint,manual){
   const dt=pcm.length/this.rate,rms=Math.sqrt(energy/Math.max(1,pcm.length));
   const active=this.duration>0;
   const threshold=Math.max(.00285,this.floor*(active?1.57:2.48));
   const block=this.rate===16000?pcm.slice():Float32Array.from({length:Math.round(16000*dt)},(_,i)=>pcm[Math.floor(i*this.rate/16000)]||0);
   if(!active&&rms<threshold){
     this.floor=Math.max(.00036,this.floor*.94+.06*rms);
     this.pre.push(block);if(this.pre.length>4)this.pre.shift();return;
   }
   if(!active)this.frames=this.pre;
   this.frames.push(block);
   this.duration+=dt;this.peak=Math.max(rms,this.peak);
   this.hush=rms<Math.max(threshold,this.peak*.064)?this.hush+dt:0;
   if(this.hush<.193&&this.duration<4.39)return;
   const parts=this.frames,ok=this.duration-this.hush>=.18&&this.duration<4.39&&this.peak>=.004;
   this.reset();
   if(!ok)return;
   const samples=new Float32Array(parts.reduce((a,b)=>a+b.length,0));
   let at=0;for(const part of parts){samples.set(part,at);at+=part.length}
   const r=this.decoder.rank(samples,mode);
   if(!r?.list.length)return;
   const best=r.list[0];
   // A shared motion gives no evidence about a number or a beam colour.
   // Never use the default card, previous form or pose hint to outvote a
   // better acoustic match within the same family.
   const group=label=>/^(超级赛亚人[一二三四蓝]|自在极意功|界王拳)$/.test(label)?1:
     label==='龟派气功波'||label==='伽力克炮'?2:0;
   const family=mode==='body'?group(best.label):0;
   const candidate=name=>family&&group(name)===family?best:r.list.find(x=>x.label===name);
   const prompted=candidate(hint);
   const selected=candidate(manual);
   // An independent, sustained pose can break a phonetic tie. It cannot
   // create an audio event from silence, and is never used for hand chants.
   // A short unrelated remark must not become a command merely because
   // the player lifted their arms. Allow extra tolerance only as a call
   // is sustained, keeping short syllable sequences conservative.
   const support=n=>Math.min(.8,Math.max(0,Math.min((r.frames-72)*.08,(r.frames/n-10.5)*.53)));
   const bodyLimit=n=>n<=5?2.42:2.94+support(n);
   if(mode==='body'&&prompted&&r.frames>=prompted.n*4&&r.frames<=prompted.n*22){
     const tolerance=support(prompted.n);
     const behind=best.score-prompted.score;
     // Browser noise suppression can clip the sustained vowel of a yell.
     // Let a pose decide between two plausible readings. An isolated weak
     // winner (often room speech) must still meet the ordinary threshold.
     const closeCall=prompted.n>=6&&r.frames>=62&&r.frames>=prompted.n*8.5&&
       behind>0&&behind<=.95&&prompted.score>=-3.54&&best.score>=-3.13;
     if(closeCall||(prompted.score>=-bodyLimit(prompted.n)&&behind<=.54+tolerance*.55)){
       this.deliver(prompted.label);return;
     }
   }
   if(selected&&selected.score>=best.score-.18&&selected.score>-(mode==='wand'?3.62:mode==='body'?Math.min(3.19,bodyLimit(selected.n)):3.19)&&
      selected.n>=6&&r.frames>=selected.n*3.7){
     this.deliver(selected.label);return;
   }
   const manualLanguage=language!=='auto';
   const floor=(mode==='wand'?3.19:mode==='body'?2.94:2.86)+(manualLanguage?.23:0);
   const limit=best.n<=5?2.23:best.n<=7?floor-.29:floor;
   if(best.score< -limit||r.margin<(best.n<=6?.76:.39)||r.frames<best.n*3.4||r.frames>best.n*22)return;
   this.deliver(best.label);
 }
}

// The two streaming Zipformers share one WebAssembly runtime. Only the
// active mode has an open search graph. Each acoustic lane sees a different
// phase of the 320 ms decoder stride, without copying the neural weights.
let wasm,matcher,repeats,calls,vocabulary,zh,en,rate=0,engines=[],audioPtr=0,capacity=0;
let mode='',language='zh',clock=0,lastSound=0,quiet=0,lastWord=-Infinity,generation=0;
let manual='',hint='',ignoreHitsUntil=0,englishVocabulary=englishWords;
let englishCandidate=null,bodyCandidate=null;
let mobile=false,noiseFloor=.00001,preRoll=null,multilingual=false,embedded=false,configured=false;
let queue=Promise.resolve();
let mandarinOnly=false,modelUrls;
const encodedModels={},pendingAssets=new Map();
const recent=new Map();
const files = [
  ['/encoder.onnx',675349,12827909], ['/decoder.onnx',0,675349],
  ['/joiner.onnx',12827909,13081319], ['/tokens.txt',13081319,13082946]
];
async function bytes(encoded,path) {
  let buf;
  if (encoded) {
    if(encoded.startsWith('gzip:'))encoded=encoded.slice(5);
    buf=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  }else{
    const response=await fetch(path,{credentials:'same-origin'});
    if (!response.ok) throw Error('无法载入 '+path);
    buf=new Uint8Array(await response.arrayBuffer());
  }
  if(buf[0]!==0x1f||buf[1]!==0x8b)return buf;
  const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function pointer(text) {
  const size=wasm.lengthBytesUTF8(text)+1, p=wasm._malloc(size);
  if(!p)throw Error('语音引擎内存不足');
  wasm.stringToUTF8(text,p,size);
  return p;
}

function report(label,lang,extra={}){
 // The single English word "Explosion" can coincide with half of a Mandarin
 // seal. Let the second syllable arrive before accepting a destructive cast.
 // This delay applies to that one English word in automatic mode only.
 if(mode==='hand'&&language==='auto'){
   if(lang==='en'&&label==='爆裂魔法'&&!extra.resolved){
     if(clock-lastWord>.65&&!englishCandidate)englishCandidate={label,lang,extra,until:clock+.465};
     return;
   }
   if(lang!=='en')englishCandidate=null;
 }
 if(mode==='body'&&matcher.matching&&matcher.started&&!extra.custom&&!extra.settled){
   if(!bodyCandidate)bodyCandidate={label,lang,extra,until:clock+.36};
   return;
 }
 if(!label||matcher.training||clock<ignoreHitsUntil||clock-lastWord<.33||clock-(recent.get(label)??-10)<(mode==='body'?1.23:.96))return;
 if(mode&&vocabulary.some(v=>v.label===label&&v.mode&&v.mode!==mode))return;
 recent.set(label,clock);lastWord=clock;
 if(mode==='wand'&&extra.tokens?.length>=5&&!extra.custom)repeats.observe(label,lang,clock);
 self.postMessage({type:'hit',text:label,lang,generation,at:clock,...extra});
}
function clearLanes(){
 englishCandidate=null;bodyCandidate=null;preRoll=null;
 for(const engine of engines)for(const id of engine.lanes)wasm._SherpaOnnxResetKeywordStream(engine.handle,id);
 calls?.reset();
}
function openEngine(data,layout,entries,lang){
 if(!entries.length)return;
 const lines=entries.flatMap(({phrases,score,threshold},i)=>phrases.map(p=>p+' :'+score+' #'+threshold+' @k'+i));
 for(const [name,begin,end] of layout)wasm.FS.writeFile(name,data.subarray(begin,end));
 const args=[...layout.map(f=>f[0]),lines.join('\n')].map(pointer);
 let handle;
 try {handle=wasm._SherpawCreateKeywordSpotter(...args,5)}
 finally{
   for(const p of args)wasm._free(p);
   for(const [name] of layout)wasm.FS.unlink(name);
 }
 if(!handle)throw Error('咒语识别器未能初始化');
 const engine={handle,entries,lang,lanes:[]};
 engines.push(engine);
 // Stagger short wand commands more densely to catch initial consonants.
 const wand=mode==='wand'&&lang==='zh';
 const offsets=mobile?(wand?[0,.10,.20]:[0,.16]):
   (wand?[0,.04,.08,.12,.16,.20,.24,.28]:[0,.08,.16,.24]);
 for(const offset of offsets){
   const id=wasm._SherpaOnnxCreateKeywordStream(handle);
   if(!id)throw Error('无法建立语音通道');
   engine.lanes.push(id);if(offset)feed(engine,id,new Float32Array(Math.round(rate*offset)));
 }
}
async function loadModel(key,path){
 let encoded=encodedModels[key];
 // Only legacy callers supply model strings directly. Keep their optional
 // sources available for a later language switch without a network path.
 if(!mobile||key==='model')delete encodedModels[key];
 if(embedded&&!encoded){
   encoded=await new Promise(resolve=>{
     pendingAssets.set(key,resolve);
     self.postMessage({type:'asset',key});
   });
   if(!encoded)throw Error('无法载入 '+path);
 }
 return bytes(encoded,modelUrls[key]||path);
}
async function configure(next,lang){
 if(mandarinOnly)lang='zh';
 // No wand command has a Japanese-only reading. Retain the two usable
 // languages for that page, preserving the player's choice on return.
 if(next==='wand'&&lang==='ja')lang='auto';
 if(configured&&next===mode&&lang===language)return;
 const useZh=lang==='zh'||lang==='auto';
 const useEn=multilingual&&(lang==='en'||lang==='auto');
 const useKana=multilingual&&(lang==='auto'||lang==='ja'||lang==='en'&&next==='wand');
 const [mandarin,english,kana]=await Promise.all([
   useZh&&!zh?loadModel('model','mandarin.bin'):null,
   useEn&&!en?loadModel('english','english.bin'):null,
   useKana&&!calls?loadModel('japanese','kana.bin'):null
 ]);
 if(mandarin&&mandarin.length!==13082946||english&&english.length!==5253530)throw Error('语音模型不完整');
 if(mandarin)zh=mandarin;
 if(english)en=english;
 if(kana)calls=new AcousticCalls(kana,rate,label=>report(label,mode==='wand'?'en':'ja',{phonetic:true}));
 for(const e of engines){
   for(const id of e.lanes)wasm._SherpaOnnxDestroyOnlineStream(id);
   wasm._SherpaOnnxDestroyKeywordSpotter(e.handle);
 }
 // Drop decoded optional assets when returning to Mandarin on a phone.
 if(mobile&&lang==='zh'){en=null;calls=null}
 engines=[];repeats.reset();mode=next;language=lang;hint='';englishCandidate=bodyCandidate=preRoll=null;calls?.reset();
 matcher.setScope(mode==='body'?vocabulary.filter(x=>x.mode==='body').map(x=>x.label):null);
 const accept=entry=>!mode||!entry.mode||entry.mode===mode;
 if(useZh)openEngine(zh,files,vocabulary.filter(accept),'zh');
 if(useEn){
   const words=englishVocabulary.filter(x=>accept(vocabulary.find(v=>v.label===x.label)||x));
   openEngine(en,englishFiles,words,'en');
 }
 configured=true;
}
async function init(message){
 mobile=!!message.mobile;
 if(mobile)lastSound=-Infinity;
 embedded=!!message.embedded;
 mandarinOnly=!!message.mandarinOnly;
 modelUrls={model:message.modelUrl,english:message.englishUrl,japanese:message.japaneseUrl};
 multilingual=!mandarinOnly&&(message.multilingual??!!(message.mode||message.englishModel||message.japaneseModel));
 if(!embedded)Object.assign(encodedModels,{model:message.model,english:message.englishModel,japanese:message.japaneseModel});
 const binary=await bytes(message.wasm,message.wasmUrl||'kws.wasm');
 wasm=await Module({wasmBinary:binary,locateFile:()=> 'kws.wasm'});
 vocabulary=message.vocabulary;rate=message.sampleRate;
 if(message.englishVocabulary)englishVocabulary=message.englishVocabulary;
 repeats=new WandRepeats(rate);
 matcher=new Pronunciation(rate,report=>{
   if(['saved','cancel','timeout'].includes(report.stage)){ignoreHitsUntil=clock+.57;clearLanes()}
   self.postMessage({type:'adapt',...report});
 });
 await configure(message.mode||'',message.language||'zh');
 status('ready');
}
function status(type){
 self.postMessage({type,mode,language,lanes:engines.reduce((n,e)=>n+e.lanes.length,0)});
}
function feed(engine,id,pcm){
 const detector=engine.handle;
 if(pcm.byteLength>capacity){
   if(audioPtr)wasm._free(audioPtr);
   capacity=pcm.byteLength;audioPtr=wasm._malloc(capacity);
   if(!audioPtr)throw Error('语音缓冲区内存不足');
 }
 wasm.HEAPF32.set(pcm,audioPtr/4);
 wasm._SherpaOnnxOnlineStreamAcceptWaveform(id,rate,audioPtr,pcm.length);
 while(wasm._SherpaOnnxIsKeywordStreamReady(detector,id)){
   wasm._SherpaOnnxDecodeKeywordStream(detector,id);
   const result=wasm._SherpaOnnxGetKeywordResult(detector,id);
   if(!result)throw Error('本地识别出错');
   try{
     const code=wasm.UTF8ToString(wasm._SherpawKeywordResultKeyword(result));
     if(!code)continue;
     wasm._SherpaOnnxResetKeywordStream(detector,id);
     const entry=engine.entries[Number(code.slice(1))];
     if(!entry)continue;
     const tokens=[],timestamps=[];
     for(let i=0;i<wasm._SherpawKeywordResultCount(result);i++){
       tokens.push(wasm.UTF8ToString(wasm._SherpawKeywordResultToken(result,i)));
       timestamps.push(wasm._SherpawKeywordResultTimestamp(result,i));
     }
     report(entry.label,engine.lang,{tokens,timestamps,threshold:entry.threshold});
   }finally{wasm._SherpaOnnxDestroyKeywordResult(result)}
 }
}
function processPCM(pcm){
 const dt=pcm.length/rate;clock+=dt;
 if(englishCandidate&&clock>=englishCandidate.until){
   const candidate=englishCandidate;englishCandidate=null;
   report(candidate.label,candidate.lang,{...candidate.extra,resolved:true});
 }
 let energy=0;
 for(let i=0;i<pcm.length;i++){
   const v=Math.min(1,Math.max(-1,pcm[i]));pcm[i]=v;energy+=v*v;
 }
 const fit=matcher.process(pcm,energy,clock);
 if(fit&&clock-lastWord>.72){
   bodyCandidate=null;
   report(fit,'custom',{custom:true});
 }else if(bodyCandidate&&(!matcher.started||clock>=bodyCandidate.until)){
   const candidate=bodyCandidate;bodyCandidate=null;
   report(candidate.label,candidate.lang,{...candidate.extra,settled:true});
 }
 // Preserve the normal decoder's priority. Only independent recent hits
 // can seed the short-lived, local fallback. Its output never teaches it.
 const echo=mode==='wand'&&!matcher.training?repeats.push(pcm,clock):null;
 const meanSq=energy/pcm.length;
 const gate=mobile?Math.min(.00035,Math.max(.000022,noiseFloor*4.2)):.00000225;
 if(meanSq>gate)lastSound=clock;
 else if(mobile)noiseFloor+=(meanSq-noiseFloor)*.06;
 if(clock-lastSound>(mobile?.85:1.12)){
   // Retain just the last quiet block for weak initial consonants. No
   // decoder work until speech resumes, and never across a discard.
   if(mobile&&!matcher.training)preRoll=pcm;
   quiet+=dt;return;
 }
 const onset=preRoll;preRoll=null;
 if(quiet>.44)clearLanes();quiet=0;
 if(matcher.training)return;
 for(const engine of engines)for(const id of engine.lanes){
   if(onset)feed(engine,id,onset);
   feed(engine,id,pcm);
 }
 if(calls&&(language==='auto'||language==='ja'&&mode!=='wand'||language==='en'&&mode==='wand')){
   calls.push(pcm,energy,mode,language,hint,manual);
 }
 if(echo&&clock-lastWord>.72)report(echo.label,echo.lang,{repeated:true});
}
async function handle(data){
   if(data.type==='init')await init(data);
   else if(data.type==='sync'&&matcher){manual=data.label;matcher.setLabel(manual)}
   else if(data.type==='hint')hint=data.label;
   else if(data.type==='configure'&&matcher){await configure(data.mode,data.language);status('configured')}
   else if(data.type==='learn'&&matcher){clearLanes();repeats.reset();matcher.begin(data.label)}
   else if(data.type==='cancelLearn'&&matcher)matcher.cancel();
   else if(data.type==='discard'&&matcher){
     generation=data.generation??generation+1;matcher.clear();repeats.reset();hint='';
     clearLanes();recent.clear();lastWord=-Infinity;ignoreHitsUntil=Math.max(ignoreHitsUntil,clock+.10);
   }
   else if(data instanceof Float32Array&&matcher)processPCM(data);
}
self.onmessage=({data})=>{
 // Model replies unblock the current configuration. Keep all other control
 // messages and PCM in arrival order, including during rapid mode changes.
 if(data.type==='asset'){
   pendingAssets.get(data.key)?.(data.encoded);pendingAssets.delete(data.key);
   return;
 }
 queue=queue.then(()=>handle(data)).catch(error=>{
   self.postMessage({type:'error',message:error.message||String(error)});
 });
 return queue;
};
