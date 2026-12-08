module.exports = async function notificationListener({ trackingId, destinationCity, email }) {
  try {
    if (!email) throw new Error('Customer email is missing');
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} to ${destinationCity}`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId}`);
  } catch (error) {
    console.error(`[NOTIFY] error ${trackingId}:`, error.message);
  }
};
