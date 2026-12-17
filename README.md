# WasteWise

WasteWise is a small, software-only web prototype for a school waste-sorting project. It accepts a photo, runs a locally stored Teachable Machine TensorFlow.js image model in the browser, and shows the model's top category and confidence. It also gives cautious, non-final disposal guidance for **Paper**, **Plastic**, **Metal**, and **Other**.

## Current setup status

The exported Teachable Machine model is installed. Its labels were checked and are **Paper**, **Plastic**, **Metal**, and **Other**; it also includes the weight file referenced by the model manifest. WasteWise will show a real model result only after an image is selected and analyzed.

## Add the trained model

1. Open your image project in [Teachable Machine](https://teachablemachine.withgoogle.com/).
2. Choose **Export Model**.
3. Choose **TensorFlow.js**, then download the model ZIP file.
4. Unzip the download.
5. Copy `model.json`, `metadata.json`, and **every** `.bin` weight file into this project's `model` folder.

Your folder should look like this:

```text
WasteWise/
├── index.html
├── app.js
├── styles.css
└── model/
    ├── model.json
    ├── metadata.json
    └── *.bin
```

Keep the names of the exported files unchanged. In particular, `model.json` refers to the weight filename, so moving or renaming a `.bin` file will stop the model from loading. The class names in Teachable Machine should be exactly `Paper`, `Plastic`, `Metal`, and `Other` for the tailored guidance to match.

## Run it locally

Do not double-click `index.html`: browsers restrict local model-file loading from `file://` pages. Instead, open **Terminal** inside the project folder and run:

```bash
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000) in a browser. Leave the Terminal window open while testing; press `Control` + `C` there when you want to stop the server.

When the model is correctly installed, the masthead will say **Model Status: Connected · bundled local model**. Upload a clear photo, choose a camera frame, or select a sample to begin a reading.

## Features

- Editorial broadsheet interface with responsive mobile layout.
- Live local model, optional Teachable Machine model-folder URL, and a clearly labelled simulated Demo Mode.
- Upload, clipboard paste, optional camera capture, and quick-test specimens.
- Confidence breakdown, low-confidence retake notice, Swachh Bharat-inspired disposal routes, and special handling filters for the Other class.
- Local-only scan ledger, impact estimates, correction feedback, and CSV feedback export. These records are stored only in the current browser using localStorage.

## Notes and limits

- The image itself is handled in your browser; the app does not upload it to a server.
- The needed TensorFlow.js and Teachable Machine browser libraries are included in the vendor folder, so the app can run locally without an internet connection once this folder is on the Mac.
- A confidence score is the model's relative score, not proof that the category is correct.
- Demo Mode is intentionally simulated and is visibly labelled as such; use Live Model for genuine predictions.
- Local recycling rules differ. Batteries, electronics, medicines, chemicals, pressurised containers, and sharp/broken items should be checked with an adult or your local waste service rather than put into an ordinary recycling bin based on this app.
- Improve the model after testing: use varied, correctly labelled training images and evaluate it with photos it has never seen before.

## Edit the visual design in Canva

Import `WasteWise-Canva-Design.svg` into Canva to edit the page mockup's text, colors, and shapes. Canva may import some SVG parts as a grouped graphic; if so, select it and choose **Ungroup**. This is a visual mockup, not the live app. To change the working website, edit `styles.css` for colors/layout and `index.html` for page text and structure.
