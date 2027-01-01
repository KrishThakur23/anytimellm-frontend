self.addEventListener("push", event => {
  const {id, stage} = event.data.json()
  event.waitUntil(self.registration.showNotification(
    ["New order request", "Order waiting 5 minutes", "Order waiting 15 minutes"][stage],
    {body: "Open AnytimeLLM to review pending orders.", tag: "order-" + id,
     icon: "/apple-touch-icon.png", data: {id}, renotify: true}
  ))
})
self.addEventListener("notificationclick", event => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow("/dashboard?review=" + encodeURIComponent(event.notification.data.id)))
})
