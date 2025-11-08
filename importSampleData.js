import admin from 'firebase-admin';
import { readFileSync } from 'fs';

const serviceAccount = JSON.parse(
  readFileSync('./serviceAccountKey.json', 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const angelCake = {
  name: "Angel Food Cake",
  image: "https://example.com/sambola.jpg",
  category: "Desserts",
  description: "A delicious Sri Lankan dish.",
  price: 250,
  isPopular: true
};

async function addSingleItem() {
  try {
    await db.collection('foodItems').add(angelCake);
    console.log('✅ Angel Food Cake added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

addSingleItem();
