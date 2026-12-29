import { NodeAPI } from 'node-red'
export default function (RED: NodeAPI) {
  function signalK(config) {
    RED.nodes.createNode(this, config)
    const node = this

    node.on('input', (msg) => {
      const _ = node.context().global.get('lodash')

      const firstMessage = node.context().get('firstMessage')
      const lastValue = node.context().get('lastValue')

      if (!firstMessage || !_.isEqual(msg.payload, lastValue)) {
        node.context().set('firstMessage', Date.now())
        node.context().set('lastValue', msg.payload)
      } else {
        const diff = Date.now() - firstMessage
        if (diff > config.delay) {
          node.send(msg)
          node.status({ fill: 'green', shape: 'dot', text: `sent` })
        } else {
          node.status({ fill: 'green', shape: 'dot', text: `${diff / 1000}s` })
        }
      }
    })
  }
  RED.nodes.registerType('signalk-delay', signalK)
}
