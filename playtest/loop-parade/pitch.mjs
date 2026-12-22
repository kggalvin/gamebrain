// Copyright 2012, Google Inc.
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions are
// met:
//
//     * Redistributions of source code must retain the above copyright
// notice, this list of conditions and the following disclaimer.
//     * Redistributions in binary form must reproduce the above
// copyright notice, this list of conditions and the following disclaimer
// in the documentation and/or other materials provided with the
// distribution.
//     * Neither the name of Google Inc. nor the names of its
// contributors may be used to endorse or promote products derived from
// this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
// A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
// OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
// SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
// LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
// DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
// THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
// (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
// OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

// Adapted from the Jungle pitch shifter in Singy Songy. Two delay taps
// crossfade 50 ms apart. A single bipolar ramp per tap works in both
// directions. The inaudible tap rewinds while its partner is at full gain.
export class Jungle {
  constructor(context) {
    this.context = context
    this.input = context.createGain()
    this.output = context.createGain()
    const rate = context.sampleRate
    const frames = 2 * Math.round(rate * .05)
    const ramp = context.createBuffer(1, frames, rate)
    const fade = context.createBuffer(1, frames, rate)
    const positions = ramp.getChannelData(0)
    const levels = fade.getChannelData(0)
    for (let i = 0; i < frames; i++) {
      positions[i] = i / frames - .5
      const distance = Math.abs(2 * positions[i])
      const level = Math.sqrt(1 - distance)
      // Normalize the overlapping fades so the center setting is transparent.
      levels[i] = level / (level + Math.sqrt(distance))
    }
    this.sources = []
    const start = context.currentTime
    this.taps = [0, frames / 2].map(offset => {
      const delay = context.createDelay(.1)
      const depth = context.createGain()
      const mix = context.createGain()
      mix.gain.value = depth.gain.value = 0
      this.input.connect(delay).connect(mix).connect(this.output)
      depth.connect(delay.delayTime)
      for (const [buffer, target] of [[ramp, depth], [fade, mix.gain]]) {
        const source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(target)
        source.start(start, offset / rate)
        this.sources.push(source)
      }
      return { delay, depth, mix }
    })
  }

  setOffset(value) {
    // Match Jungle's 0.5 × 100 ms delay depth. A decreasing delay
    // raises pitch and an increasing delay lowers it.
    const now = this.context.currentTime
    const span = value * .05
    for (const { delay, depth } of this.taps) {
      delay.delayTime.setTargetAtTime(Math.abs(span) / 2, now, .01)
      depth.gain.setTargetAtTime(-span, now, .01)
    }
  }

  dispose() {
    for (const source of this.sources) {
      source.stop()
      source.disconnect()
    }
    this.input.disconnect()
    this.output.disconnect()
    for (const { delay, depth, mix } of this.taps) {
      delay.disconnect()
      depth.disconnect()
      mix.disconnect()
    }
  }
}
