/*
 *  Copyright (c) 2017 The WebRTC project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
describe('Safari shim', () => {
  const shim = require('../../src/js/safari/safari_shim');
  let window;

  beforeEach(() => {
    window = {
      RTCPeerConnection: jest.fn()
    };
  });

  describe('shimRemoteStreamsAPI', () => {
    it('getRemoteStreams existence', () => {
      shim.shimRemoteStreamsAPI(window);
      const pc = new window.RTCPeerConnection();
      expect(pc.getRemoteStreams().length).toBe(0);
    });
  });

  describe('legacy createOffer shim converts offer into transceivers', () => {
    let pc, stub, options;
    beforeEach(() => {
      stub = jest.fn();
      window.RTCPeerConnection.prototype.createOffer = function() {};
      shim.shimCreateOfferLegacy(window);

      pc = new window.RTCPeerConnection();
      pc.getTransceivers = function() {
        return [];
      };
      pc.addTransceiver = stub;

      options = {
        offerToReceiveAudio: false,
        offerToReceiveVideo: false,
      };
    });

    it('when offerToReceive Audio is true', () => {
      options.offerToReceiveAudio = true;
      pc.createOffer(options);
      expect(stub.mock.calls.length).toBe(1);
      expect(stub.mock.calls[0]).toEqual(['audio', {direction: 'recvonly'}]);
    });

    it('when offerToReceive Video is true', () => {
      options.offerToReceiveVideo = true;
      pc.createOffer(options);
      expect(stub.mock.calls.length).toBe(1);
      expect(stub.mock.calls[0]).toEqual(['video', {direction: 'recvonly'}]);
    });

    it('when both offers are false', () => {
      pc.createOffer(options);
      expect(stub.mock.calls.length).toBe(0);
    });

    it('when both offers are true', () => {
      options.offerToReceiveAudio = true;
      options.offerToReceiveVideo = true;
      pc.createOffer(options);
      expect(stub.mock.calls.length).toBe(2);
      expect(stub.mock.calls[0]).toEqual(['audio', {direction: 'recvonly'}]);
      expect(stub.mock.calls[1]).toEqual(['video', {direction: 'recvonly'}]);
    });

    it('when offerToReceive has bit values', () => {
      options.offerToReceiveAudio = 0;
      options.offerToReceiveVideo = 1;
      pc.createOffer(options);
      expect(stub.mock.calls.length).toBe(1);
      expect(stub.mock.calls[0]).toEqual(['video', {direction: 'recvonly'}]);
    });
  });

  describe('conversion of RTCIceServer.url', () => {
    let nativeStub;
    beforeEach(() => {
      nativeStub = jest.spyOn(window, 'RTCPeerConnection');
      shim.shimRTCIceServerUrls(window);
    });

    const stunURL = 'stun:stun.l.google.com:19302';
    const url = {url: stunURL};
    const urlArray = {url: [stunURL]};
    const urls = {urls: stunURL};
    const urlsArray = {urls: [stunURL]};

    describe('does not modify RTCIceServer.urls', () => {
      it('for strings', () => {
        new window.RTCPeerConnection({iceServers: [urls]});
        expect(nativeStub.mock.calls.length).toBe(1);
        expect(nativeStub.mock.calls[0][0]).toEqual({
          iceServers: [urls],
        });
      });

      it('for arrays', () => {
        new window.RTCPeerConnection({iceServers: [urlsArray]});
        expect(nativeStub.mock.calls.length).toBe(1);
        expect(nativeStub.mock.calls[0][0]).toEqual({
          iceServers: [urlsArray],
        });
      });
    });

    describe('transforms RTCIceServer.url to RTCIceServer.urls', () => {
      it('for strings', () => {
        new window.RTCPeerConnection({iceServers: [url]});
        expect(nativeStub.mock.calls.length).toBe(1);
        expect(nativeStub.mock.calls[0][0]).toEqual({
          iceServers: [urls],
        });
      });

      it('for arrays', () => {
        new window.RTCPeerConnection({iceServers: [urlArray]});
        expect(nativeStub.mock.calls.length).toBe(1);
        expect(nativeStub.mock.calls[0][0]).toEqual({
          iceServers: [urlsArray],
        });
      });
    });
  });
});
