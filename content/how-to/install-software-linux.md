---
title: "How to Install Software on Ubuntu and Debian"
description: "Install programs on Ubuntu and Debian the safe way: apt from the official repos, vendor repositories, .deb files, snap, flatpak, AppImage or source."
h1: "How to Install a Program on Linux (Ubuntu & Debian)"
primary: "how to install a program linux"
cluster: "Packages & updates"
cxPrompt: "install docker"
related: "apt-package-manager, add-apt-repository, install-docker-linux, update-upgrade-linux, download-files-wget-curl-linux, extract-tar-zip-linux"
updated: 2026-12-23
---

Install software from your distribution's repositories with APT whenever the program is there. Search for it, preview the install, then install:

```bash
sudo apt update
apt search htop
apt-get -s install htop
sudo apt install htop
```

<!-- cx -->

## Which method to use

Work down this list and stop at the first option that has the program in the version you need:

| Method | Updates | Use it when |
|---|---|---|
| APT, distribution repositories | With your normal system updates | The program is packaged (most server software is) |
| APT, vendor repository | With your normal system updates | You need the vendor's newer version (Docker, PostgreSQL, Node.js) |
| `.deb` file | Manual, unless it adds a repository | The vendor ships only a download |
| Snap or Flatpak | Snap automatic; Flatpak via `flatpak update` | Desktop apps, or snaps the vendor maintains |
| AppImage | Manual | A single portable desktop app |
| Build from source | Manual | Nothing else exists |

Packages from the distribution are built and signed by Ubuntu or Debian and receive security updates through `apt upgrade`. Everything further down the list is trusted only as far as you trust whoever published it.

## Install from the distribution repositories

```bash
apt show nginx
apt policy nginx
sudo apt install nginx
```

`apt show` describes the package and `apt policy` shows which version would be installed and from which repository. See [the APT package manager](/how-to/apt-package-manager) for the full set of commands.

## Add a vendor's repository

When the distribution's version is too old, many vendors publish their own APT repository with a signing key. Once it is added, `apt install` and `apt upgrade` handle it like any other package. Follow the vendor's official instructions and see [add-apt-repository](/how-to/add-apt-repository) for how keys and repository files work, and [installing Docker](/how-to/install-docker-linux) for a complete example.

## Install a .deb file

Inspect the file first, then let APT install it so dependencies are resolved:

```bash
dpkg -I ./package.deb
dpkg -c ./package.deb
sudo apt install ./package.deb
```

`dpkg -I` shows the package name, version and dependencies; `dpkg -c` lists the files it would install. The `./` matters: without a path, APT searches the repositories for a package with that name. Prefer `apt install ./file.deb` over `dpkg -i`, which doesn't fetch missing dependencies and leaves the package half-configured. Download `.deb` files only from the vendor's own site over HTTPS.

## Snap and Flatpak

Snap is installed by default on Ubuntu. On Debian, install it first with `sudo apt install snapd`.

```bash
snap find vlc
sudo snap install vlc
snap list
```

Flatpak is used mostly for desktop apps, with Flathub as the main source:

```bash
sudo apt install flatpak
sudo flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install flathub org.gimp.GIMP
```

Both run apps in a sandbox. Snaps update automatically; Flatpak apps stay at their installed version until you run `flatpak update` or a desktop software updater applies updates. Check the publisher on the store page: a verified publisher is the vendor itself.

## AppImage

An AppImage is one executable file. Make it executable and run it:

```bash
chmod +x ./App.AppImage
./App.AppImage
```

AppImages need FUSE 2. Install `libfuse2t64` on Ubuntu 24.04 and Debian 13, or `libfuse2` on Debian 12.

## Build from source

Use this only as a last resort, because nothing updates the result for you:

```bash
sudo apt install build-essential
./configure
make
sudo make install
```

Most projects install into `/usr/local`, so they don't collide with APT's files. Read the project's README for its own dependencies and build steps.

## Check what's installed and uninstall

| Installed with | Check | Uninstall |
|---|---|---|
| APT or `.deb` | `apt list --installed nginx` or `dpkg -l \| grep nginx` | `sudo apt remove nginx` |
| Snap | `snap list` | `sudo snap remove vlc` |
| Flatpak | `flatpak list` | `flatpak uninstall org.gimp.GIMP` |
| AppImage | The file itself | Delete the file |

`command -v nginx` prints the path of a command if one is on your `PATH`, whichever way it was installed.

## Common errors

**"E: Unable to locate package".** Run `sudo apt update` and check the exact name with `apt search`. If it still isn't found, it isn't in your enabled repositories.

**"Download is performed unsandboxed as root".** A harmless notice when you install a local `.deb`: APT's download user can't read the file where it is. The install still works.

**"dlopen(): error loading libfuse.so.2".** The AppImage needs FUSE 2; install the package listed in the AppImage section above.

**"dependency problems - leaving unconfigured".** A `.deb` was installed with `dpkg -i`. Run `sudo apt -f install` to fetch the missing dependencies.

## Frequently asked questions

### Do I need sudo to install software?

Yes, for APT, `.deb` files and Snap, because they install system-wide. An AppImage runs from your home directory without root.

### Snap or APT: which is better?

On a server, prefer APT packages: they update with the rest of the system and behave like everything else. Use a snap when the vendor publishes it as their official package.

### Is it safe to run a curl | bash install script?

It runs code from the internet as root without review. Download the script first, read it, and prefer the vendor's APT repository when one is offered.
