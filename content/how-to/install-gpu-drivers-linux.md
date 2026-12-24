---
title: "Install GPU Drivers on Linux (NVIDIA, AMD, Intel)"
description: "Check your graphics card and install GPU drivers on Ubuntu and Debian: NVIDIA setup, built-in AMD and Intel drivers, Secure Boot and nvidia-smi fixes."
h1: "How to Check Hardware and Install GPU Drivers on Linux"
primary: "linux nvidia drivers"
cluster: "System info & monitoring"
cxPrompt: "install the right driver for my graphics card"
related: "check-linux-version, install-software-linux, add-apt-repository, reboot-shutdown-linux"
updated: 2026-12-24
---

Find out which graphics card you have and which driver it uses now:

```bash
lspci -k | grep -EA3 'VGA|3D|Display'
```

On Ubuntu with an NVIDIA card, list the drivers that fit, then install the recommended one:

```bash
sudo ubuntu-drivers list
```

```bash
sudo ubuntu-drivers install
```

Restart the computer and check the driver with `nvidia-smi`. AMD and Intel cards normally need no extra driver.

<!-- cx -->

## Which driver do you need?

`Kernel driver in use` in the `lspci` output shows what's active:

| Card | Driver | What to do |
|---|---|---|
| Intel | `i915` or `xe` | Nothing. It's part of Linux |
| AMD | `amdgpu` | Nothing. It's part of Linux |
| NVIDIA | `nouveau` | Works for a basic desktop. Install NVIDIA's driver for games, CUDA and AI |
| NVIDIA | `nvidia` | NVIDIA's driver is already active |

If AMD or Intel graphics are slow or missing, update the system first. A very new card may need a newer kernel and firmware than your release has.

## Install NVIDIA drivers on Ubuntu

Refresh the package lists and see what an upgrade would change:

```bash
sudo apt update
apt-get -s --with-new-pkgs upgrade
```

If the list looks right, upgrade, then restart if a new kernel was installed:

```bash
sudo apt upgrade
```

**Desktop or gaming.** `ubuntu-drivers install` picks the recommended version. To choose one yourself, use a number from the list:

```bash
sudo ubuntu-drivers install nvidia:595
```

**Server, CUDA or AI.** Use the server drivers, which are supported for longer:

```bash
sudo ubuntu-drivers list --gpgpu
```

```bash
sudo ubuntu-drivers install --gpgpu
```

The server install can leave out `nvidia-smi`. Add the utilities package with the same version number as the driver, for example:

```bash
sudo apt install nvidia-utils-595-server
```

Then restart:

```bash
sudo reboot
```

If `ubuntu-drivers` is missing, run `sudo apt install ubuntu-drivers-common`. Don't mix this with the `.run` installer from NVIDIA's website. APT doesn't know about its files, and the next kernel update can break the driver.

## Install NVIDIA drivers on Debian

NVIDIA's driver is in Debian's `non-free` section. Check whether APT can see it:

```bash
apt-cache policy nvidia-driver
```

If the candidate is `(none)`, or nothing is printed, add `contrib non-free non-free-firmware` after `main` in your Debian sources. They're in `/etc/apt/sources.list` or `/etc/apt/sources.list.d/debian.sources`. The driver is built for your kernel, so you need the headers for the same kernel type. Check which one is running:

```bash
uname -r
```

| The name ends in | Headers package |
|---|---|
| `cloud-amd64` | `linux-headers-cloud-amd64` |
| `rt-amd64` | `linux-headers-rt-amd64` |
| `amd64` only | `linux-headers-amd64` |

Install that package with the driver. For the standard kernel:

```bash
sudo apt update
sudo apt install linux-headers-amd64 nvidia-driver nvidia-smi
```

Restart afterwards. Debian 13 ships driver 550 and Debian 12 ships 535. Newer cards, such as the GeForce RTX 50 series, need a later driver than either, which NVIDIA offers in its own [APT repository](/how-to/add-apt-repository).

## Check that the driver works

```bash
nvidia-smi
cat /proc/driver/nvidia/version
```

`nvidia-smi` shows the card, the driver version, the temperature and the programs that use it. The CUDA version in the corner is the newest one that the driver supports. It doesn't mean that the CUDA toolkit is installed.

For AMD and Intel, check that the desktop uses the card:

```bash
sudo apt install mesa-utils
glxinfo -B
```

If the renderer says `llvmpipe`, the processor is drawing everything and the graphics driver isn't in use.

## Check the rest of your hardware

| Hardware | Command |
|---|---|
| Processor | `lscpu` |
| Memory | `free -h` |
| Disks | `lsblk -o NAME,SIZE,MODEL,TYPE,MOUNTPOINTS` |
| USB devices | `lsusb` |
| Everything, in short form | `sudo lshw -short` |
| Computer model | `sudo dmidecode -s system-product-name` |

## Secure Boot

With Secure Boot on, Linux only loads signed drivers. See if it's on:

```bash
mokutil --sb-state
```

On Ubuntu, `ubuntu-drivers` prefers ready-made signed drivers, so there's usually nothing to do. Debian builds the driver on your computer and signs it with a local key that your firmware doesn't trust yet. Register that key and choose a one-time password:

```bash
sudo mokutil --import /var/lib/dkms/mok.pub
```

At the next restart, a blue screen appears. Choose **Enroll MOK**, then **Continue**, and enter that password. You need to be at the screen for this, so plan console access for a remote machine.

## Common errors

**"NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver".** The driver isn't loaded. Restart first. If it still fails, check Secure Boot, and look for a failed build with `sudo dkms status`.

**"Failed to initialize NVML: Driver/library version mismatch".** An update replaced the driver while the old one was running. Restart the computer.

**A black screen after the installation.** Choose recovery mode in the boot menu's advanced options, open a root shell, and remove the driver as shown below.

**The driver stopped working after a kernel update.** The headers for the new kernel are probably missing. On Ubuntu, run `sudo apt install linux-headers-$(uname -r)`. On Debian, install the headers package that matches your kernel type, as shown in the Debian section above.

## Remove the NVIDIA driver

Simulate it first, and read the list for anything you want to keep, such as CUDA packages:

```bash
apt-get -s purge '*nvidia*'
```

If the list is right, remove the packages and restart. Linux goes back to the `nouveau` driver:

```bash
sudo apt purge '*nvidia*'
```

## Frequently asked questions

### Should I choose the open or the proprietary NVIDIA driver?

Packages ending in `-open` use NVIDIA's open kernel modules, which work with the GTX 16 and RTX 20 series and newer, and are required for the RTX 50 series. Older cards need the package without `-open`. `ubuntu-drivers` picks a suitable one for you.

### How do I use the GPU in Docker?

Install the driver on the host as shown here, then add the NVIDIA Container Toolkit from NVIDIA's repository. The containers don't need a driver of their own.

### Do I need to install drivers for other hardware?

Rarely. Most drivers are part of the Linux kernel. If Wi-Fi or Bluetooth is missing, the device usually needs firmware, which comes from `linux-firmware` on Ubuntu and from the `non-free-firmware` section on Debian.
