import {portraitFeed, Portraits} from '../../graphogram/portrait-feed.js'

// The mesh publishes a packed portrait, never the raw camera. Keep its video
// playing for remote audio. Only display the decoded square, including locally.
export class CameraMasks {
  constructor(onChange) {
    this.views = new Map()
    this.portraits = new Portraits((video, state) => {
      const {canvas} = this.views.get(video)
      canvas.dataset.matte = state
      canvas.hidden = state === 'loading' || state === 'off'
      onChange?.(video, state)
    })
  }

  install(room) {
    room.mesh.setMask(portraitFeed)
  }

  sync(video) {
    let view = this.views.get(video)
    if (!view) {
      // A browser picture-in-picture window would display the two packed
      // squares rather than the portrait that the player sees in this room.
      video.disablePictureInPicture = true
      const canvas = document.createElement('canvas')
      canvas.className = 'cameraCutout'
      canvas.width = canvas.height = 320
      canvas.hidden = true
      canvas.dataset.matte = 'off'
      view = {canvas, track: null}
      this.views.set(video, view)
    }
    const track = video.srcObject?.getVideoTracks().find(t => t.readyState === 'live') ?? null
    if (track !== view.track) {
      view.track = track
      if (track) this.portraits.bind(video, video, view.canvas)
      else this.portraits.remove(video)
    }
    return view.canvas
  }

  remove(video) {
    this.portraits.remove(video)
    this.views.get(video)?.canvas.remove()
    this.views.delete(video)
  }

  close() {
    for (const video of this.views.keys()) this.remove(video)
    this.portraits.close()
  }
}
