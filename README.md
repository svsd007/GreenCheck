# GreenCheck
Check how green your neighborhood is by inputting coordinates of the desired area and it will generate an image of the area with the specifed years and season.

<p align="center">
  <img src="Screenshots/Vancouver_ndvi.png" width="48%">
  <img src="Screenshots/Seattle_ndvi.png" width="48%">
</p>

# How It Works
- Uses 5 satellite images with the least cloud coverage taken within the same season of both years, 
  makes 4 composite 2d arrays with 2 median red pixel values and 2 median near infrared values from both years
- Uses NDVI index to measure the change between the images from both years
- Calculates percent change of NDVI from both years.


## Run GreenCheck on Windows

Install Node.js 24 and run `.\run.cmd ui` to build the React interface and open http://127.0.0.1:5050.
Search by city or pick a suggested city. The 35 configured study areas use their existing
bounds. Other [GeoNames](https://www.geonames.org/) entries use approximate 24 km
square samples. Completed maps are saved locally in `.greencheck-cache`.
Keep the terminal open during analysis. Press Ctrl+C there to stop the server.
For the original command-line workflow, follow the steps below.

With Python 3.12 installed, open PowerShell in the project folder and run

```powershell
.\run.cmd
```

The launcher creates or reuses the local `.venv-test` environment. It runs
pip on first use and whenever `requirements.txt` changes. Ordinary pulls
and pushes reuse the installed packages. Satellite imagery still needs internet access.

In VS Code, select `.venv-test\Scripts\python.exe` for this workspace.
When adding a library, add its pip package name to `requirements.txt` and
commit that file with your code. Each checkout keeps its own environment.
To repair missing packages manually, run

```powershell
.\.venv-test\Scripts\python.exe -m pip install -r requirements.txt
```

# Future Improvements:
- Adjust ImageSearcher to use existing number of images that it could find if there was less than 5 images found within that year and warn user that it might not be as accurate
- Add more masking such as snow, cloud shadows to increase its accuracy since these factors can also affect red/near infrared light reflections.

