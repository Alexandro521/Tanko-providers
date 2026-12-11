# Contributions are welcome

## **Basic:**

Create a file—ideally named after the provider you intend to implement—and export a *default* function that adheres to the `InitFn` type for its arguments and return value.
This function receives an argument named `Lib`, which includes the following properties:

- **Cheerio:**
Use `cheerio` module for scraping via HTTP. I recommend using this option whenever possible. Even if your provider requires a browser for certain parts, you can opt for a hybrid approach where you use Cheerio for the parts that don't.

- **Axios**
You have access to the `Axios` module for making HTTP requests.

- **Utils**
With the `utils` module, you have access to a set of utilities to facilitate development.

Within this function, define a class that implements the `MangaProvider` interface; the details for the implementation are explored below.

How you implement the different methods isn't really important. You can use any methods you want to obtain the data. You also don't need to handle errors; any errors will be caught by the invoker and displayed as an on-screen notification.

### Properties

1. Define the `name` property with the name of your provider.

2. Define the HTTP headers required by your provider in the `customHeaders` property.

- **Page argument:**
You can receive a Page object from Playwright through the constructor if your provider needs a browser to obtain manga. If possible, avoid using this and use scraping via HTTP.

### Temporary rules

These rules are temporary restrictions that will disappear in future versions.

1. Currently, and until this rule is removed from this document, the list of The chapters returned by the `getChapterList` method must be sorted in descending order, why? Poor application design; there's a utility called `sortChapterList` that does this job.

2. The chapter title format must include the chapter number: e.g., `chapter 10: etc...`. This is usually included by default in the provider's data, but it's important to emphasize it.

Create a new entry in `registry.json` and fill in the corresponding fields, using the other already-registered providers as an example.

Run the tests to verify that your provider is functioning correctly. Also, ensure you have a clone of the main application repository so that you can link its `utils` module to run the tests. You will also need to set up an `.env` file; refer to `.env.example` for the variables that need to be defined.

