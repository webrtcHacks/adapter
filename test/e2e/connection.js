/*
 *  Copyright (c) 2017 The WebRTC project authors. All Rights Reserved.
 *
 *  Use of this source code is governed by a BSD-style license
 *  that can be found in the LICENSE file in the root of the source
 *  tree.
 */
/* eslint-env node */
'use strict';

describe('establishes a connection', () => {
  let pc1;
  let pc2;
  function throwError(err) {
    console.error(err.toString());
    throw err;
  }

  function negotiate(pc, otherPc) {
    return pc.createOffer()
      .then(function(offer) {
        return pc.setLocalDescription(offer);
      }).then(function() {
        return otherPc.setRemoteDescription(pc.localDescription);
      }).then(function() {
        return otherPc.createAnswer();
      }).then(function(answer) {
        return otherPc.setLocalDescription(answer);
      }).then(function() {
        return pc.setRemoteDescription(otherPc.localDescription);
      });
  }

  beforeEach(() => {
    pc1 = new RTCPeerConnection(null);
    pc2 = new RTCPeerConnection(null);

    pc1.onicecandidate = event => pc2.addIceCandidate(event.candidate);
    pc2.onicecandidate = event => pc1.addIceCandidate(event.candidate);
  });
  afterEach(() => {
    pc1.close();
    pc2.close();
  });

  it('with promises', (done) => {
    pc1.oniceconnectionstatechange = function() {
      if (pc1.iceConnectionState === 'connected' ||
          pc1.iceConnectionState === 'completed') {
        done();
      }
    };

    var constraints = {video: true};
    navigator.mediaDevices.getUserMedia(constraints)
      .then(function(stream) {
        stream.getTracks().forEach(track => pc1.addTrack(track, stream));
        return negotiate(pc1, pc2);
      })
      .catch(throwError);
  });

  it('with streams in both directions', (done) => {
    pc1.oniceconnectionstatechange = function() {
      if (pc1.iceConnectionState === 'connected' ||
          pc1.iceConnectionState === 'completed') {
        done();
      }
    };

    var constraints = {video: true};
    navigator.mediaDevices.getUserMedia(constraints)
      .then(function(stream) {
        stream.getTracks().forEach(track => pc1.addTrack(track, stream));
        stream.getTracks().forEach(track => pc2.addTrack(track, stream));
        return negotiate(pc1, pc2);
      })
      .catch(throwError);
  });

  describe('with addTrack', () => {
    it('and all tracks of a stream', (done) => {
      pc1.oniceconnectionstatechange = function() {
        if (pc1.iceConnectionState === 'connected' ||
            pc1.iceConnectionState === 'completed') {
          done();
        }
      };

      pc2.ontrack = function(event) {
        expect(event.streams).to.have.length(1);
        expect(event.streams[0].getAudioTracks()).to.have.length(1);
        expect(event.streams[0].getVideoTracks()).to.have.length(1);
      };

      var constraints = {audio: true, video: true};
      navigator.mediaDevices.getUserMedia(constraints)
        .then(function(stream) {
          stream.getTracks().forEach(function(track) {
            pc1.addTrack(track, stream);
          });
          return negotiate(pc1, pc2);
        })
        .catch(throwError);
    });

    it('but only the audio track of an av stream', (done) => {
      pc1.oniceconnectionstatechange = function() {
        if (pc1.iceConnectionState === 'connected' ||
            pc1.iceConnectionState === 'completed') {
          done();
        }
      };

      pc2.ontrack = function(event) {
        expect(event.streams).to.have.length(1);
        expect(event.streams[0].getAudioTracks()).to.have.length(1);
        expect(event.streams[0].getVideoTracks()).to.have.length(0);
      };

      var constraints = {audio: true, video: true};
      navigator.mediaDevices.getUserMedia(constraints)
        .then(function(stream) {
          stream.getAudioTracks().forEach(function(track) {
            pc1.addTrack(track, stream);
          });
          return negotiate(pc1, pc2);
        })
        .catch(throwError);
    });

    it('as two streams', (done) => {
      let streams = [];
      pc1.oniceconnectionstatechange = function() {
        if (pc1.iceConnectionState === 'connected' ||
            pc1.iceConnectionState === 'completed') {
          expect(streams).to.have.length(2);
          done();
        }
      };

      pc2.ontrack = function(event) {
        expect(event.streams).to.have.length(1);
        expect(event.streams[0].getTracks()).to.have.length(1);
        streams.push(event.streams[0]);
      };

      var constraints = {audio: true, video: true};
      navigator.mediaDevices.getUserMedia(constraints)
        .then(function(stream) {
          var audioStream = new MediaStream(stream.getAudioTracks());
          var videoStream = new MediaStream(stream.getVideoTracks());
          audioStream.getTracks().forEach(function(track) {
            pc1.addTrack(track, audioStream);
          });
          videoStream.getTracks().forEach(function(track) {
            pc1.addTrack(track, videoStream);
          });
          return negotiate(pc1, pc2);
        })
        .catch(throwError);
    });
  });

  it('with no explicit end-of-candidates', function(done) {
    pc1.oniceconnectionstatechange = function() {
      if (pc1.iceConnectionState === 'connected' ||
          pc1.iceConnectionState === 'completed') {
        done();
      }
    };

    pc1.onicecandidate = (event) => {
      if (event.candidate) {
        pc2.addIceCandidate(event.candidate).catch(throwError);
      }
    };
    pc2.onicecandidate = (event) => {
      if (event.candidate) {
        pc1.addIceCandidate(event.candidate).catch(throwError);
      }
    };

    var constraints = {video: true};
    navigator.mediaDevices.getUserMedia(constraints)
      .then(function(stream) {
        stream.getTracks().forEach(function(track) {
          pc1.addTrack(track, stream);
        });
        return negotiate(pc1, pc2);
      })
      .catch(throwError);
  });

  describe('with datachannel', function() {
    it('establishes a connection', (done) => {
      pc1.oniceconnectionstatechange = function() {
        if (pc1.iceConnectionState === 'connected' ||
            pc1.iceConnectionState === 'completed') {
          done();
        }
      };

      pc1.createDataChannel('foo');
      negotiate(pc1, pc2)
        .catch(throwError);
    });
  });

  it('and calls the video loadedmetadata', (done) => {
    pc2.addEventListener('track', function(e) {
      var v = document.createElement('video');
      v.autoplay = true;
      v.addEventListener('loadedmetadata', function() {
        done();
      });
      v.srcObject = e.streams[0];
    });
    var constraints = {video: true};
    navigator.mediaDevices.getUserMedia(constraints)
      .then(function(stream) {
        stream.getTracks().forEach(function(track) {
          pc1.addTrack(track, stream);
        });
        return negotiate(pc1, pc2);
      })
      .catch(throwError);
  });

  it('and triggers the connectionstatechange event', (done) => {
    pc1.onconnectionstatechange = function() {
      if (pc1.connectionState === 'connected') {
        done();
      }
    };

    var constraints = {video: true};
    navigator.mediaDevices.getUserMedia(constraints)
      .then(function(stream) {
        stream.getTracks().forEach(track => pc1.addTrack(track, stream));
        return negotiate(pc1, pc2);
      })
      .catch(throwError);
  });
});
