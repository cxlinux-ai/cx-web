---
title: "How to Update and Upgrade Ubuntu and Debian"
description: "Update Ubuntu and Debian safely: apt update vs upgrade vs full-upgrade, kernel updates, snap refresh, and upgrading to a new Ubuntu or Debian release."
h1: "How to Update and Upgrade Ubuntu and Debian"
primary: "update linux ubuntu"
cluster: "Packages & updates"
cxPrompt: "update everything safely"
related: "linux-security-updates, apt-package-manager, linux-backups, install-software-linux, check-linux-version, reboot-shutdown-linux, install-gpu-drivers-linux"
updated: 2026-12-23
---

Refresh the package lists, preview the upgrade, then apply it:

```bash
sudo apt update
apt-get -s --with-new-pkgs upgrade
sudo apt upgrade
```

`apt update` only downloads the latest package lists; `apt upgrade` installs the newer versions. The simulation in the middle changes nothing.

<!-- cx -->

## update vs upgrade vs full-upgrade

| Command | What it does | Removes packages |
|---|---|---|
| `sudo apt update` | Downloads current package lists from your repositories | No, installs nothing |
| `sudo apt upgrade` | Upgrades installed packages and installs new dependencies | No |
| `sudo apt full-upgrade` | Same, and removes packages when an upgrade requires it | Yes, when needed |

Preview each one before you run it:

```bash
apt list --upgradable
apt-get -s --with-new-pkgs upgrade
apt-get -s dist-upgrade
```

The last line previews `full-upgrade`. Read its list of removals before running it for real. Packages "kept back" by `apt upgrade` are explained in [security updates](/how-to/linux-security-updates), which also covers automatic security updates with unattended-upgrades.

## Kernel updates and reboots

A new kernel installs alongside the old one and takes effect only after a reboot.

```bash
uname -r
dpkg -l 'linux-image-*' | grep ^ii
[ -f /var/run/reboot-required ] && cat /var/run/reboot-required
```

`uname -r` shows the kernel that's running now; the `dpkg` line lists kernels installed on disk. If the newest installed kernel is newer than the running one, schedule a reboot. Old kernels are cleaned up by `sudo apt autoremove`, which always keeps the running kernel and the most recent ones.

## Update snaps

On Ubuntu, snaps update themselves in the background several times a day. To see pending updates and apply them now:

```bash
snap refresh --list
sudo snap refresh
```

## Upgrade to a new Ubuntu release

Ubuntu upgrades one release at a time. By default, an LTS release such as 24.04 is offered only the next LTS, and only once that release's first point release (for example 26.04.1) is out.

Back up first (see [Linux backups](/how-to/linux-backups)), then bring the current release fully up to date and reboot. Preview first and read the removals:

```bash
sudo apt update
apt-get -s dist-upgrade
```

```bash
sudo apt full-upgrade
sudo reboot
```

Check which release you're on and whether an upgrade is offered:

```bash
cat /etc/os-release
do-release-upgrade -c
```

Then start the upgrade:

```bash
sudo do-release-upgrade
```

It shows a summary of the changes and asks before it starts. Over SSH, it offers to start a second SSH server on port 1022 as a fallback; open that port in your firewall only if you want the fallback. Have console access from your provider ready in case the connection drops.

Which upgrades are offered is set in `/etc/update-manager/release-upgrades`:

```ini
Prompt=lts
```

`lts` offers only LTS-to-LTS upgrades, `normal` offers every new release (including interim ones), and `never` turns the prompt off.

## Upgrade to a new Debian release

Debian has no upgrade tool; you point APT at the new release's codename. For Debian 12 (bookworm) to Debian 13 (trixie), follow the official Debian release notes for your architecture, because they list the known issues. The outline:

```bash
sudo apt update
apt-get -s dist-upgrade
```

If the preview looks right, finish the current release and save a copy of the APT configuration:

```bash
sudo apt full-upgrade
sudo cp -a /etc/apt /root/apt-backup-bookworm
grep -rn bookworm /etc/apt/sources.list /etc/apt/sources.list.d/
```

The `grep` shows every repository line you need to change. Replace `bookworm` with `trixie` in each file it lists, for example:

```bash
sudo sed -i 's/bookworm/trixie/g' /etc/apt/sources.list
```

Check third-party repositories separately: change them only if the vendor publishes a trixie repository. Then upgrade in two steps. First the minimal upgrade:

```bash
sudo apt update
sudo apt upgrade --without-new-pkgs
```

Then preview the full upgrade against the new release and read every package it would remove:

```bash
apt-get -s dist-upgrade
```

```bash
sudo apt full-upgrade
sudo reboot
```

Skipping a release (11 straight to 13) isn't supported; upgrade one release at a time.

## Common errors

**"No new release found".** Either you're already on the newest release that `Prompt` allows, or the next LTS isn't offered yet because its first point release hasn't shipped.

**"Please install all available updates for your release before upgrading".** Run `sudo apt update && sudo apt full-upgrade`, reboot, and try `do-release-upgrade` again.

**"Could not get lock /var/lib/dpkg/lock-frontend".** Automatic updates are running. Wait for them to finish; don't delete the lock.

**"dpkg was interrupted".** A previous run stopped partway. Run `sudo dpkg --configure -a`, then `sudo apt -f install`.

## Frequently asked questions

### Does apt update upgrade my packages?

No. `apt update` only refreshes the list of available versions. Run `apt upgrade` or `apt full-upgrade` to install them.

### Is apt full-upgrade safe?

It's safe for routine use, but it can remove packages to resolve dependency changes. Preview it with `apt-get -s dist-upgrade` and read the removals first.

### How long is my release supported?

Ubuntu LTS releases get five years of standard security updates, and Debian stable releases get about three years from the Debian security team plus long-term support after that. Plan release upgrades well before the end date.
