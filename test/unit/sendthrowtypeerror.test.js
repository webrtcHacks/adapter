/*
 *  Copyright (c) 2026 The adapter.js project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
describe('send throws a TypeError', () => {
  const shim = require('../../src/js/common_shim');
  let window;
  let origCreateDataChannel;
  beforeEach(() => {
    window = {
      RTCPeerConnection: jest.fn(),
    };
    origCreateDataChannel = () => ({readyState: 'open', send: jest.fn()});
    window.RTCPeerConnection.prototype.createDataChannel =
      origCreateDataChannel;
  });

  it('natively in Chrome 149', () => {
    shim.shimSendThrowTypeError(window, {browser: 'chrome', version: 149});
    expect(window.RTCPeerConnection.prototype.createDataChannel)
      .toBe(origCreateDataChannel);
  });

  it('for messages exceeding maxMessageSize in Chrome 148', () => {
    shim.shimSendThrowTypeError(window, {browser: 'chrome', version: 148});
    const pc = new window.RTCPeerConnection();
    pc.sctp = {maxMessageSize: 5};
    const channel = pc.createDataChannel('test');
    expect(() => channel.send('12345')).not.toThrow();
    expect(() => channel.send('123456')).toThrow(TypeError);
  });
});
