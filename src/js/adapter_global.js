/*
 *  Copyright (c) 2016 The WebRTC project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
// Entry point for the bundle, exposes adapter as a global.
import adapter from './adapter_core.js';

window.adapter = adapter;
