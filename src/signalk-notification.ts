import { NodeAPI } from 'node-red'
import coreDebug from 'debug'
import { getServer } from './config-client.js'
const debug = coreDebug('node-red-contrib-signalk:signalk-notification')

export default function (RED: NodeAPI) {
  function SignalKNotification(config) {
    RED.nodes.createNode(this, config)
    const node = this

    const server = getServer(RED, node, config)

    if (!server) {
      return
    }

    let showingStatus = false
    function showStatus() {
      if (!showingStatus) {
        node.status({ fill: 'green', shape: 'dot', text: 'sending' })
        showingStatus = true
        setTimeout(() => {
          node.status({})
          showingStatus = false
        }, 1000)
      }
    }

    // flows from node-red-embedded have the name without 'notifications.'
    const path =
      config.notification === 'any' || config.notification.length === 0
        ? 'notifications.*'
        : config.notification.startsWith('notifications.')
          ? config.notification
          : `notifications.${config.notification}`

    const on_delta = (delta) => {
      try {
        const notification = delta.updates[0].values[0]

        debug('received notification', notification)
        debug('config state', config.state)

        if (
          config.state === 'any' ||
          (notification.value && notification.value.state == config.state)
        ) {
          showStatus()
          node.send({ payload: notification })
        }
      } catch (err) {
        server.onError(node, err)
      }
    }

    const onStop = []

    const onAvailable = () => {
      debug('connected, subscribing with path %s', path)
      server.subscribe('vessels.self', path, undefined, onStop, on_delta)
    }

    server.on('available', onAvailable)

    node.on('close', function () {
      server.removeListener('available', onAvailable)
      onStop.forEach((f) => f())
    })
  }

  RED.nodes.registerType('signalk-notification', SignalKNotification)
}
