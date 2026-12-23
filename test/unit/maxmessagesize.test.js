/*
 *  Copyright (c) 2026 The adapter.js project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
describe('maxMessageSize', () => {
  const shim = require('../../src/js/common_shim');
  let window;
  let origSetRemoteDescription;
  beforeEach(() => {
    window = {
      RTCPeerConnection: jest.fn(),
    };
    origSetRemoteDescription = jest.fn();
    window.RTCPeerConnection.prototype.setRemoteDescription =
      origSetRemoteDescription;
  });

  // Simulates a native RTCSctpTransport being exposed as pc.sctp.
  function shimNativeSctp() {
    Object.defineProperty(window.RTCPeerConnection.prototype, 'sctp', {
      get() {
        return null;
      },
      configurable: true,
    });
  }

  describe('does nothing if', () => {
    it('RTCPeerConnection is not defined', () => {
      expect(() => shim.shimMaxMessageSize({})).not.toThrow();
    });
  });

  describe('Safari behaviour', () => {
    it('does not wrap setRemoteDescription when sctp is supported', () => {
      shimNativeSctp();
      shim.shimMaxMessageSize(window);

      expect(window.RTCPeerConnection.prototype.setRemoteDescription)
        .toBe(origSetRemoteDescription);
    });

    it('wraps setRemoteDescription when sctp is not supported', () => {
      shim.shimMaxMessageSize(window);

      expect(window.RTCPeerConnection.prototype.setRemoteDescription)
        .not.toBe(origSetRemoteDescription);
      expect(window.RTCPeerConnection.prototype).toHaveProperty('sctp');
    });

    [
      ['', 65536],
      ['a=max-message-size:0\r\n', 65536],
      ['a=max-message-size:1000\r\n', 1000],
      ['a=max-message-size:262144\r\n', 65536],
    ].forEach(([line, expected]) => {
      it('determines ' + expected + ' for ' + JSON.stringify(line), () => {
        shim.shimMaxMessageSize(window);

        const pc = new window.RTCPeerConnection();
        pc.setRemoteDescription({type: 'offer', sdp: 'v=0\r\n' +
          'm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' + line});
        expect(pc.sctp.maxMessageSize).toBe(expected);
      });
    });
  });
});
