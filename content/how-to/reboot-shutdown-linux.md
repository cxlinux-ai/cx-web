---
title: "How to Reboot or Shut Down Linux (Command Line)"
description: "Reboot or shut down Linux from the command line, schedule or cancel it, check whether a reboot is needed after updates, and restart a remote server safely."
h1: "How to Reboot or Shut Down Linux"
primary: "linux reboot command"
cluster: "System info & monitoring"
cxPrompt: "reboot this server at 3am"
related: "linux-security-updates, systemctl-manage-services, check-linux-version, cron-jobs-linux"
updated: 2026-12-24
---

Restart the computer right away:

```bash
sudo reboot
```

Shut it down and turn the power off:

```bash
sudo poweroff
```

Both stop services in the right order first. Save your work, because open programs are closed.

<!-- cx -->

## Before you reboot a server

See who's logged in and whether anything is asking to block a shutdown, such as a running update:

```bash
who
systemd-inhibit --list
```

Check that the services you rely on start by themselves after a boot:

```bash
systemctl is-enabled ssh nginx
```

`ssh` may show `disabled` on newer Ubuntu releases, where `ssh.socket` starts it instead. Check that with `systemctl is-enabled ssh.socket`.

If you changed `/etc/fstab`, test it now. A mistake there can stop the machine from booting:

```bash
sudo findmnt --verify
```

For a remote server, make sure that you can reach the provider's web console in case SSH doesn't come back.

## Schedule or cancel a reboot

| Task | Command |
|---|---|
| Reboot now | `sudo shutdown -r now` |
| Reboot in 10 minutes | `sudo shutdown -r +10` |
| Reboot at 03:00 | `sudo shutdown -r 03:00` |
| Shut down in 10 minutes, with a message | `sudo shutdown -h +10 "Back at 14:00"` |
| Show a scheduled shutdown | `shutdown --show` |
| Cancel it | `sudo shutdown -c` |

If you leave out the time, `shutdown` waits one minute. Logged-in users get a warning, and new logins are blocked for the last five minutes. The time uses the server's time zone, which `timedatectl` shows. If your version doesn't know `--show`, use `cat /run/systemd/shutdown/scheduled`.

## Do I need to reboot after an update?

Ubuntu creates a file when an update needs a restart, for example after a new kernel:

```bash
cat /var/run/reboot-required /var/run/reboot-required.pkgs
```

"No such file or directory" means that no restart is waiting. Debian doesn't always create that file. Compare the running kernel with the installed ones instead:

```bash
uname -r
ls /boot/vmlinuz-*
```

Many updates only need a service restart. `sudo needrestart` lists which ones, and you can install it with `sudo apt install needrestart`. [How to Install Security Updates](/how-to/linux-security-updates) shows how to reboot automatically at night.

## Check that it came back properly

After you log in again:

```bash
uptime -s
systemctl --failed
```

The first shows when the machine started, and the second lists services that didn't. To look into the previous boot, for example after a crash:

```bash
journalctl --list-boots
sudo journalctl -b -1 -e
```

If only one boot is listed, the journal isn't kept across restarts. [How to Read Logs on Linux](/how-to/linux-logs-journalctl) explains how to change that.

## When the reboot hangs

A message such as "A stop job is running for ..." means that systemd is waiting for one service, usually for up to 90 seconds. Let it finish.

If the machine is stuck but you still have a shell, this skips the orderly stop of services. It still tries to write data and unmount the drives:

```bash
sudo systemctl reboot --force
```

As a last resort, hold the power button or use the reset function in your provider's console. Unsaved data can be lost.

## Common errors

**"Call to Reboot failed: Interactive authentication required" or "Access denied".** Use `sudo`.

**"Operation inhibited by ...".** A program such as the package manager asked the system not to shut down. Wait until it's finished.

**"System has not been booted with systemd as init system".** You're inside a container or an older WSL setup. Restart the container from the host, or run `wsl --shutdown` in Windows.

**SSH says "Connection closed by remote host".** That's expected while the server restarts. Give it a minute or two, then connect again.

## Frequently asked questions

### What is the difference between reboot, shutdown and poweroff?

`reboot` restarts and `poweroff` turns the machine off, both at once. `shutdown` can do either and lets you set a time and a message. On current Ubuntu and Debian, all of them go through systemd.

### Does shutting down a cloud server stop the billing?

Often not. Many providers keep charging for a server that's powered off, because its disk and address stay reserved. Check your provider's rules, and remember that you need the console to turn it on again.

### How often should I reboot a Linux server?

When an update needs it, mainly for new kernels and core libraries. A long uptime isn't a goal, because it usually means that security fixes are installed but not active.
