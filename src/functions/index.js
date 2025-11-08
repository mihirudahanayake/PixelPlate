const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.manageUser = functions.https.onRequest(async (req, res) => {
  // Add authentication, validation, and authorization here for security!
  const { uid, action } = req.body;

  try {
    if (action === 'delete') {
      await admin.auth().deleteUser(uid);
      return res.status(200).send('User deleted');
    }
    if (action === 'disable') {
      await admin.auth().updateUser(uid, { disabled: true });
      return res.status(200).send('User disabled');
    }
    if (action === 'enable') {
      await admin.auth().updateUser(uid, { disabled: false });
      return res.status(200).send('User enabled');
    }
    return res.status(400).send('Invalid action');
  } catch (e) {
    return res.status(500).send(e.message);
  }
});
