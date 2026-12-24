---
title: "APT Package Manager: Linux apt Commands Guide"
description: "Use the apt package manager on Ubuntu and Debian: install, remove, purge and autoremove packages, search and inspect them, and query dpkg safely."
h1: "How to Use the APT Package Manager on Ubuntu and Debian"
primary: "linux apt"
cluster: "Packages & updates"
cxPrompt: "what does apt autoremove do here"
related: "install-software-linux, update-upgrade-linux, add-apt-repository, linux-security-updates"
updated: 2026-12-23
---

APT installs, upgrades and removes software on Ubuntu and Debian from signed package repositories. Refresh the package lists, preview the change, then install:

```bash
sudo apt update
apt-get -s install nginx
sudo apt install nginx
```

`apt-get -s` simulates the command and prints exactly what would be installed or removed, without changing anything.

<!-- cx -->

## apt vs apt-get

Both use the same package database and repositories. `apt` is the newer command for people at a terminal: it shows a progress bar, colour and friendlier output. `apt-get` and `apt-cache` have a stable output format, so use them in scripts. `apt` prints "WARNING: apt does not have a stable CLI interface" when its output is piped for that reason.

| Task | Interactive | Scripts |
|---|---|---|
| Refresh package lists | `sudo apt update` | `sudo apt-get update` |
| Install | `sudo apt install pkg` | `sudo apt-get install -y pkg` |
| Search | `apt search word` | `apt-cache search word` |
| Details | `apt show pkg` | `apt-cache show pkg` |
| Versions and source repo | `apt policy pkg` | `apt-cache policy pkg` |

## Install, remove and clean up

Preview each change with `-s` immediately before you run it. First the removal:

```bash
apt-get -s purge nginx
```

```bash
sudo apt purge nginx
```

Then preview what `autoremove` would take now that `nginx` is gone, and run it only if the list looks right:

```bash
apt-get -s autoremove
```

```bash
sudo apt autoremove
```

Use `remove` instead of `purge` to keep the package's configuration files.

| Command | What it does |
|---|---|
| `sudo apt install pkg` | Installs a package and its dependencies |
| `sudo apt remove pkg` | Removes the program, keeps its configuration files in `/etc` |
| `sudo apt purge pkg` | Removes the program and its system configuration files |
| `sudo apt autoremove` | Removes dependencies that nothing installed manually needs any more |
| `sudo apt reinstall pkg` | Reinstalls the same version (repairs deleted files) |

`autoremove` only removes packages marked as automatically installed. Read its list before you confirm: if something you rely on appears, mark it as manual so APT keeps it:

```bash
apt-mark showmanual
sudo apt-mark manual python3-venv
```

Neither command touches your home directory. What happens to data under `/var/lib` depends on the package: some purge scripts ask whether to delete databases (MariaDB does). Back up application data first and read every prompt before you answer.

## Search and inspect packages

```bash
apt search "web server"
apt show nginx
apt policy nginx
```

`apt show` prints the description, size and dependencies. `apt policy` shows the installed version, the candidate version APT would install, and which repository each comes from, which is how you check whether a package comes from the distribution or from a third-party repository (see [add-apt-repository](/how-to/add-apt-repository)).

## List installed and upgradable packages

| You want | Command |
|---|---|
| Everything installed | `apt list --installed` |
| One package | `apt list --installed nginx` |
| Packages with updates | `apt list --upgradable` |
| Packages you installed yourself | `apt-mark showmanual` |

To apply the updates, see [update and upgrade](/how-to/update-upgrade-linux).

## Query dpkg directly

`dpkg` is the lower-level tool underneath APT. It only knows about installed packages, which makes it quick for these questions:

```bash
dpkg -l | grep nginx
dpkg -L nginx
dpkg -S /usr/sbin/nginx
```

`dpkg -l` lists packages with a status column (`ii` means installed; `rc` means removed with configuration files left behind). `dpkg -L` lists the files a package installed. `dpkg -S` tells you which package owns a file.

## Free disk space from the package cache

APT keeps downloaded `.deb` files in `/var/cache/apt/archives`.

```bash
du -sh /var/cache/apt/archives
sudo apt autoclean
sudo apt clean
```

`autoclean` deletes only cached files that can no longer be downloaded. `clean` deletes the whole cache; packages are downloaded again if you need them.

## Common errors

**"apt: command not found".** The system isn't Debian or Ubuntu. Check with `cat /etc/os-release`: Fedora and RHEL use `dnf`, Arch uses `pacman`, and Alpine uses `apk`.

**"E: Unable to locate package".** The package lists are stale or the name is wrong. Run `sudo apt update`, then `apt search` for the right name. On Ubuntu, some packages are in the universe component: `sudo add-apt-repository universe`.

**"Could not get lock /var/lib/dpkg/lock-frontend".** Another APT process is running, often automatic updates. Wait for it; see [security updates](/how-to/linux-security-updates) for details. Never delete the lock file.

**"You have held broken packages".** Usually a third-party repository wants versions the distribution doesn't have. Check the package with `apt policy` and the repository it comes from.

## Frequently asked questions

### Is apt autoremove safe?

Usually. It removes only packages that were pulled in as dependencies and are no longer needed. Review the list with `apt-get -s autoremove` first, and mark anything you use directly with `sudo apt-mark manual`.

### What is the difference between remove and purge?

`remove` deletes the program but keeps its configuration files, so a reinstall picks up your old settings. `purge` deletes those configuration files too. Use `dpkg -l | grep ^rc` to find removed packages that still have configuration left.

### Should I use apt or apt-get?

Use `apt` when you type commands yourself and `apt-get` in scripts and automation. They install the same packages from the same repositories.
