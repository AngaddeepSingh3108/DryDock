import fs from "fs";
import path from "path";

const targetPath = path.join(__dirname, "../../data/test_data/orders_large.csv");
const writeStream = fs.createWriteStream(targetPath);

console.log(`Generating 50,000 row CSV at: ${targetPath}...`);

// Write headers
writeStream.write("Order ID,Customer ID,Order Date,Phone,Country\n");

// Array of sample countries
const countries = ["IN", "SG", "US", "GB", "AU", "DE"];
const phones = {
  IN: "9876543210",
  SG: "81234567",
  US: "2025550123",
  GB: "7911123456",
  AU: "412345678",
  DE: "15123456789",
};

for (let i = 1; i <= 50000; i++) {
  const orderId = `ORD-${String(i).padStart(6, "0")}`;
  let customerId = `CUST-${String(Math.floor(i * 1.3)).padStart(6, "0")}`;
  let orderDate = "2026-06-19";
  let country = countries[i % countries.length]!;
  let phone = phones[country as keyof typeof phones]!;

  // Introduce issues in ~20% of rows
  if (i % 5 === 0) {
    const errorChoice = i % 25;
    if (errorChoice === 0) {
      // Missing required field
      customerId = "";
    } else if (errorChoice === 5) {
      // Invalid date structure
      orderDate = "2026/13/45";
    } else if (errorChoice === 10) {
      // Auto-repaired date format
      orderDate = "19/06/2026";
    } else if (errorChoice === 15) {
      // Bad phone number (short length)
      phone = "12345";
    } else if (errorChoice === 20) {
      // Auto-repaired phone number (leading zero)
      phone = "0" + phone;
    }
  }

  // Row format
  writeStream.write(`${orderId},${customerId},${orderDate},${phone},${country}\n`);
}

writeStream.end();
console.log("Large CSV generation complete.");
