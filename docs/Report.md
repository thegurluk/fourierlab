# Removing periodic stripe noise with Fourier filters

**CENG 376 • Digital Image Processing**  
FourierLab project report

**Yusuf Bulut Gürlük    /    Student ID 210218005**

## Abstract

This project compares Gaussian low-pass filtering with paired Gaussian notch rejection for periodic stripe removal. It asks how much fine detail each method preserves when the noise frequency is known or estimated. Twelve controlled trials use three synthetic grayscale images. For a resolution chart with strong interference at an integer frequency, selective rejection increased peak signal-to-noise ratio (PSNR) from 18.26 to 53.73 dB. Moving the interference by half a cycle reduced the restored score to 28.32 dB. On a woven pattern, the strongest isolated peak sometimes belonged to the underlying texture. These cases show why a human should inspect the spectrum and the restored image together.

## 1. Problem and scope

Periodic interference can introduce regular bands into an image. A general smoothing filter attenuates high frequencies, including legitimate edges. A notch filter targets a small region of the spectrum. Both methods produce a grayscale image of the working dimensions. The implementation uses numerical image processing throughout and requires no training data or semantic labels.

![Resolution chart with added interference](../examples/stripes.png)

*Figure 1. Synthetic input with amplitude 44 and frequency pair ±(36, 21). The fine vertical bars belong to the original chart.*

## 2. Processing pipeline

### Input and noise model

The browser decodes a local raster image, composites transparency over white and scales the longest side down to 512 pixels if necessary, maintaining aspect ratio. Grayscale intensity is the rounded sum of 0.299R, 0.587G and 0.114B. The implementation reflects the right and lower edges to the next powers of two W and H. After filtering it removes the padding. The built-in images already measure 256 × 256 pixels.

In controlled mode, the program adds a sinusoid to the padded reference R at integer pixel positions x and y.

    I(x,y) = clip8(R(x,y) + A sin(2π (u x/W + v y/H)))

A sets the stripe amplitude. Frequencies u and v count cycles along the two axes of the padded grid. The clip8 operation rounds and limits intensities to 0 through 255. In direct cleaning mode, A is zero and the program treats the imported image as an observation with no clean reference.

### Spectrum and peak selection

A radix-2 fast Fourier transform processes rows and columns in turn. The display shifts the zero frequency to the middle and maps magnitude to 8 bits using 31 ln(1 + |F| / √(WH)). Filtering operates on the original complex coefficients. For a real image the coefficient at the opposite frequency is the complex conjugate, so the filter always uses a symmetric pair.

The interface allows three selection strategies. The controlled experiment uses the injected frequency, a user can click a peak, or the program can suggest one. The suggestion scans one half-plane, ignores radii below eight bins and display levels below 70, then ranks each remaining location by its brightness above the mean of eight neighbours spaced three bins away. The highest positive score wins. This heuristic has no knowledge of the underlying subject.

### Two filters

At signed frequency (k,l), the Gaussian low-pass gain is

    L(k,l) = exp(−2π² σ² [(k/W)² + (l/H)²]).

Here σ measures spatial blur in pixels. The Gaussian notch gain uses distances d₊ and d₋ to the paired centres. Each distance uses the shortest separation on the periodic frequency grid.

    N(k,l) = [1 − exp(−d₊² / (2s²))] [1 − exp(−d₋² / (2s²))].

The parameter s measures width in frequency bins. The program keeps the zero-frequency gain at one to preserve the mean before cropping and rounding. Each method multiplies both components of F by its real gain, applies the inverse transform, divides by WH and rounds the cropped result to eight bits. Each transform costs O(WH log(WH)) operations and uses O(WH) memory.

## 3. Experimental design

Three analytic references test different properties. The chart contains edges and bars of several widths. The smooth field contains only slow variations before quantisation. The woven pattern includes a genuine component at (35,21), one bin from an injected peak. Each reference receives amplitudes 20 and 44 and horizontal frequencies 36 and 36.5, with vertical frequency fixed at 21. All cases use low-pass σ = 2 pixels and notch s = 1.5 bins. The settings stay fixed to isolate the effect of the image and frequency. No per-image tuning or model fitting takes place.

For each of the 12 inputs, the experiment records the corrupted image, the low-pass result and notch results with known and suggested centres. The known centre gives the notch method extra information. The suggested centre gives a separate test without that information. A manual click is available for inspection and has no role in the numerical benchmark.

### Measures

PSNR = 10 log₁₀(255² / MSE), where MSE is the mean squared pixel difference from the reference. A perfect 8-bit match gives infinite PSNR. The structural similarity score (SSIM) uses non-overlapping 8 × 8 windows and population moments. For reference X and result Y, the per-window formula is

    [(2μX μY + C1)(2cov(X,Y) + C2)] /
    [(μX² + μY² + C1)(var(X) + var(Y) + C2)].

C1 = 2.55² and C2 = 7.65². The aggregate weights each window by its pixel count, including incomplete edge windows. This block variant can differ from sliding Gaussian-window implementations. Both metrics use the final displayed 8-bit values. Direct cleaning mode omits both scores because a clean reference is unavailable.

## 4. Results

The table reports selected trials as PSNR in dB followed by SSIM. The [complete measurement file](results.csv) contains all 48 records.

| Reference | A | u | Input | Low-pass | Known notch | Suggested notch |
|---|---:|---:|---:|---:|---:|---:|
| Chart | 44 | 36 | 18.26 / .3432 | 19.98 / .6216 | 53.73 / .9988 | 53.73 / .9988 |
| Chart | 44 | 36.5 | 18.27 / .3434 | 19.98 / .6142 | 28.32 / .8160 | 27.65 / .7858 |
| Smooth field | 44 | 36.5 | 18.27 / .0957 | 36.27 / .8639 | 28.30 / .7940 | 27.65 / .7544 |
| Woven texture | 20 | 36 | 25.12 / .8508 | 22.84 / .5694 | 24.13 / .7138 | 22.11 / .5431 |
| Woven texture | 44 | 36.5 | 18.27 / .5452 | 23.08 / .6005 | 25.62 / .8461 | 17.13 / .3756 |

On the chart, integer cycles concentrate energy at two bins. A narrow notch removes most of that energy and preserves the vertical bars. With half a cycle more, the wave no longer joins smoothly across the sampling boundary. Spectral leakage spreads energy beyond the notch. The suggested centre also rounds to a discrete bin.

The smooth field gives the low-pass filter an advantage when the wave leaks across bins. It has little legitimate high-frequency detail to lose. The woven case is harder. At amplitude 20 and u = 36, the suggested centre is (35,21), so it removes a strong part of the original texture. Even the known notch attenuates that nearby component. The unfiltered input has the highest PSNR of the four outputs in this case.

## 5. Limitations and conclusion

A single notch pair works best when a stable periodic component stands apart from the underlying spectrum. Real photos can contain several orientations, changing stripe spacing, clipping or interference that overlaps genuine texture. Resizing can also change the interference. The 12 trials describe controlled examples and do not estimate performance across natural photographs. A larger study could compare several notch widths on held-out photographs, while keeping manual selection separate from algorithmic suggestions.

For stable isolated peaks, start with a narrow notch and compare matching detail crops. For smooth images or broad interference, check the low-pass result as well. If texture weakens more than the interference, retain the original or revise the chosen peak.

## 6. Reproduction and course references

Open index.html in a browser to inspect the examples. With Node.js installed, run `node tests/check.js` and `node tests/experiments.js` from the project root. The latter regenerates docs/results.csv. The application and the experiment use the same functions in src/processing.js.

- S. Alp, CENG 376 Digital Image Processing, Lecture 6, “Fourier Spectrum and Phase Angle” and “Steps for Filtering in the Frequency Domain”.
- S. Alp, CENG 376 Digital Image Processing, Lecture 7, “Selective Filtering” and “Selective Filtering: Notch Filters”.
- S. Alp, CENG 376 Digital Image Processing, Lecture 8, “Periodic Noise” and “Noise Parameter Estimation”.
- Z. Wang, A. C. Bovik, H. R. Sheikh and E. P. Simoncelli, “Image Quality Assessment: From Error Visibility to Structural Similarity”, IEEE Transactions on Image Processing, 2004. [Publication](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html). The windowing choices above describe the variant implemented here.
