---
title: "How to Check Your Linux Version (Ubuntu & Debian)"
description: "Check which Linux version you're running with /etc/os-release, lsb_release, hostnamectl and uname, and find out if your Ubuntu or Debian is still supported."
h1: "How to Check Your Linux Version"
primary: "linux version command"
cluster: "System info & monitoring"
cxPrompt: "which version of Linux is this"
related: "update-upgrade-linux, linux-security-updates, install-gpu-drivers-linux, linux-system-administration"
updated: 2026-12-24
---

Print the distribution name and version with this command, which works on every current Ubuntu and Debian system:

```bash
cat /etc/os-release
```

Look for `PRETTY_NAME`, for example `Ubuntu 24.04.5 LTS` or `Debian GNU/Linux 13 (trixie)`. For the kernel version, which is a separate number, run:

```bash
uname -r
```

<!-- cx -->

## Which command shows what?

| Command | Shows |
|---|---|
| `cat /etc/os-release` | Distribution, version and codename |
| `lsb_release -a` | The same, in a shorter form |
| `hostnamectl` | Distribution, kernel, architecture and hardware or VM type |
| `cat /etc/debian_version` | Debian point release, such as `13.2` |
| `uname -r` | Running kernel version |
| `dpkg --print-architecture` | Package architecture: `amd64` or `arm64` |

`lsb_release` is missing on some minimal and container images. Use `/etc/os-release` there, or install it with `sudo apt install lsb-release`.

On Ubuntu, `/etc/debian_version` names the Debian release Ubuntu was built from, such as `trixie/sid`. It doesn't tell you the Ubuntu version.

## Version numbers and codenames

Repositories and install guides often ask for the codename instead of the number:

| Release | Codename |
|---|---|
| Ubuntu 26.04 LTS | `resolute` |
| Ubuntu 24.04 LTS | `noble` |
| Ubuntu 22.04 LTS | `jammy` |
| Debian 13 | `trixie` |
| Debian 12 | `bookworm` |
| Debian 11 | `bullseye` |

Print only the codename:

```bash
. /etc/os-release && echo "$VERSION_CODENAME"
```

Ubuntu version numbers are dates: 24.04 was released in April 2024. The third number, as in 24.04.5, is a point release. It bundles updates you already have if you install updates regularly.

## Check the version in a script

`/etc/os-release` is written so that a shell can read it directly:

```bash
. /etc/os-release
if [ "$ID" = "ubuntu" ] && dpkg --compare-versions "$VERSION_ID" ge 24.04; then
  echo "Ubuntu 24.04 or later"
else
  echo "Found $PRETTY_NAME"
fi
```

`dpkg --compare-versions` compares version numbers correctly, which a plain text comparison doesn't.

## Is your version still supported?

An unsupported release gets no security updates, so the version number matters most for this question.

- **Ubuntu LTS** releases (22.04, 24.04, 26.04) get five years of standard security updates. Ubuntu Pro extends that.
- **Ubuntu interim** releases, such as 26.10, get nine months.
- **Debian** releases get about three years of full support, then long-term support until about five years after release.

On Ubuntu, see how many of your packages are covered:

```bash
pro security-status
```

If your release is near its end, plan the move with [How to Update and Upgrade Ubuntu and Debian](/how-to/update-upgrade-linux).

## Check the version of a program

Most programs answer `--version`. For anything installed with APT, ask the package manager:

```bash
apt-cache policy openssh-server
```

`Installed` is the version you have, and `Candidate` is the version an upgrade would give you.

## Common problems

**The kernel version changed but the distribution didn't.** That's normal. Kernel updates arrive within the same release.

**`uname -r` shows an old kernel after an update.** The new kernel is installed but not running yet. Compare it with the installed ones, then [reboot](/how-to/reboot-shutdown-linux) when it suits you:

```bash
uname -r
ls /boot/vmlinuz-*
```

**A container reports a different kernel than expected.** Containers share the host's kernel. `/etc/os-release` describes the container image, while `uname -r` describes the host.

## Frequently asked questions

### How do I check my Ubuntu version from the terminal?

Run `lsb_release -a` or `cat /etc/os-release`. On the desktop you can also open Settings and look for the About page.

### What is the difference between the Linux version and the kernel version?

The distribution version, such as Ubuntu 24.04, describes the whole system and its packages. The kernel version, such as 6.8, describes only the Linux kernel. Two servers on the same Ubuntu release can run different kernels.

### How do I know if my Linux is 64-bit?

Run `dpkg --print-architecture`. `amd64` means 64-bit Intel or AMD, and `arm64` means 64-bit ARM. `uname -m` shows the same information as `x86_64` or `aarch64`.
