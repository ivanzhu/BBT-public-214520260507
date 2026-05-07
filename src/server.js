const { app, seedDefaults } = require('./app');

const port = Number(process.env.PORT || 3000);

seedDefaults()
  .then(() => {
    app.listen(port, '0.0.0.0', () => {
      // Bind to all interfaces for Docker access.
      console.log(`listening on ${port}`);
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
