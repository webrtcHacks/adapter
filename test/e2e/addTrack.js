/*
 *  Copyright (c) 2017 The WebRTC project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
/* eslint-env node */
'use strict';

describe('addTrack', () => {
  let pc;
  beforeEach(() => {
    pc = new RTCPeerConnection();
  });
  afterEach(() => {
    if (pc.signalingState !== 'closed') {
      pc.close();
    }
  });

  describe('throws an exception', () => {
    it('if the track has already been added', () => {
      return navigator.mediaDevices.getUserMedia({audio: true})
        .then(stream => {
          pc.addTrack(stream.getTracks()[0], stream);
          const again = () => {
            pc.addTrack(stream.getTracks()[0], stream);
          };
          expect(again).to.throw()
            .that.has.property('name').that.equals('InvalidAccessError');
        });
    });

    it('if the peerconnection has been closed already', () => {
      return navigator.mediaDevices.getUserMedia({audio: true})
        .then(stream => {
          pc.close();
          const afterClose = () => {
            pc.addTrack(stream.getTracks()[0], stream);
          };
          expect(afterClose).to.throw()
            .that.has.property('name').that.equals('InvalidStateError');
        });
    });
  });

  describe('and getSenders', () => {
    it('creates a sender', () => {
      return navigator.mediaDevices.getUserMedia({audio: true})
        .then(stream => {
          pc.addTrack(stream.getTracks()[0], stream);
          const senders = pc.getSenders();
          expect(senders).to.have.length(1);
          expect(senders[0].track).to.equal(stream.getTracks()[0]);
        });
    });
  });
});
