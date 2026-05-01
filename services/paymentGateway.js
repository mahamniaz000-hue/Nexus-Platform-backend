const processPayment = async (type, amount) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        status: "completed",
        provider: "mock-stripe",
        transactionId: Date.now(),
      });
    }, 800); // simulate network delay
  });
};

module.exports = { processPayment };