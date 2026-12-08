const parcelEvents = require('../events/parcelEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on('parcel-booked', (payload) => {
  (async () => {
    try {
      console.log(
        `[NOTIFY] start ${new Date().toISOString()} trackingId=${payload.trackingId} destination=${payload.destinationCity} email=${payload.email}`
      );
      await delay(2000);
      console.log(
        `[NOTIFY] done ${new Date().toISOString()} trackingId=${payload.trackingId} sms="SwiftParcel: ${payload.trackingId} booked for ${payload.destinationCity}"`
      );
    } catch (err) {
      console.error(`[NOTIFY] error ${new Date().toISOString()} ${err.message}`);
    }
  })();
});
