require("dotenv").config();

const server = require("express")();
// server.use(require("body-parser").json());
server.use(require("cors")());

const axios = require("axios"); // for CLA

server.get("/", (req, res) => {
  res.send({ hello: "World!" });
});

let port = process.env.PORT;
if (!port) {
  port = 3005;
}

const generateURL = () => {
  const crypto = require("crypto");

  const parameters = {
    "api-key": process.env.API_KEY,
    "api-secret": process.env.API_SECRET,
    "station-id": process.env.STATION_ID,
    t: Math.floor(Date.now() / 1000),
  };

  let parameterNamesSorted = [];
  for (let parameterName in parameters) {
    parameterNamesSorted.push(parameterName);
  }
  parameterNamesSorted.sort();

  // for (let parameterName of parameterNamesSorted) {
  //     console.log("Parameter name: \"" + parameterName + "\" has value \"" + parameters[parameterName] + "\"");
  // }

  const apiSecret = parameters["api-secret"];
  delete parameters["api-secret"];
  parameterNamesSorted.splice(parameterNamesSorted.indexOf("api-secret"), 1);

  let data = "";
  for (let parameterName of parameterNamesSorted) {
    data = data + parameterName + parameters[parameterName];
  }

  // console.log("Data string to hash is: \"" + data + "\"");

  // Calculate the HMAC SHA-256 hash for API Signature.
  const hmac = crypto.createHmac("sha256", apiSecret);
  hmac.update(data);
  const apiSignature = hmac.digest("hex");

  // console.log("API Signature is: \"" + apiSignature + "\"");

  // API URL
  const weatherLinkURL =
    "https://api.weatherlink.com/v2/current/" +
    parameters["station-id"] +
    "?api-key=" +
    parameters["api-key"] +
    "&api-signature=" +
    apiSignature +
    "&t=" +
    parameters["t"];

  // console.log("v2 API URL:", weatherLinkURL);
  return weatherLinkURL;
};

const getWeatherData = async (url) => {
  try {
    const response = await axios.get(url);
    // console.log(response.data)
    return response.data;
  } catch {
    console.error(err);
  }
};

server.get("/weatherlink-url", (req, res) => {
  let url = generateURL();
  res.send({ url: url });
});

server.get("/weatherlink-data", async (req, res) => {
  let url = await generateURL();
  let weatherLinkData = await getWeatherData(url);

  let weatherData = weatherLinkData.sensors[2].data[0];
  //   console.log(weatherData);
  let timestamp = weatherLinkData.generated_at;
  res.send({ weatherData: weatherData, timestamp: timestamp });
});

server.listen(port, () => {
  console.log(`the server is listening on port ${port}`);
});
