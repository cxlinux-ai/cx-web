---
title: "How to Kill a Process in Linux (kill, pkill)"
description: "Kill a process in Linux by PID, name or port with kill, pkill and fuser. Learn when to use kill -9, and what to do when a process won't stop or comes back."
h1: "How to Kill a Process in Linux"
primary: "kill process linux"
cluster: "System info & monitoring"
cxPrompt: "stop whatever is using port 3000"
related: "linux-processes, systemctl-manage-services, check-memory-linux, check-open-ports-linux"
updated: 2026-12-24
---

Find the process ID (PID) by name:

```bash
pgrep -a firefox
```

Then ask the process to stop, using the number from the first column:

```bash
kill 12345
```

Plain `kill` lets the program save its work and close properly. If it's still there after about ten seconds, force it:

```bash
kill -9 12345
```

<!-- cx -->

## Is it a service? Use systemctl instead

If systemd started the process, killing it is the wrong tool, because systemd may start it again. Check which unit it belongs to:

```bash
systemctl status 12345
```

If the first line names a service such as `nginx.service`, stop that:

```bash
sudo systemctl stop nginx
```

[How to Manage Services with systemctl](/how-to/systemctl-manage-services) covers the rest.

## Kill by name

`pkill` stops every process that matches, and it matches parts of names. Always look at the list first, with the same pattern:

```bash
pgrep -a node
```

If you want all of those gone:

```bash
pkill node
```

| Command | Matches |
|---|---|
| `pkill node` | Any process name that contains `node` |
| `pkill -x node` | Exactly `node` |
| `pkill -f 'node server.js'` | The full command line |
| `pkill -u alice` | Every process of the user `alice` |
| `killall node` | Exactly `node`, like `pkill -x` |

`pgrep` takes the same options, so preview these two as well. `-f` can match more than you expect, such as an editor that has `server.js` open:

```bash
pgrep -af 'node server.js'
```

`-u` matches everything the user runs, including their login session:

```bash
pgrep -a -u alice
```


## Kill the process on a port

This is the fix for "Address already in use". See what's listening on port 3000:

```bash
sudo ss -ltnp 'sport = :3000'
```

The `pid=` value at the end of the line is the process ID. Check what it is, then stop it:

```bash
ps -fp 12345
```

```bash
sudo kill 12345
```

If Docker shows up as `docker-proxy`, stop the container instead. `docker ps` lists the ports.

## Which signal to use

`kill` sends a signal, and the program decides how to react, except for `KILL` and `STOP`:

| Signal | Command | Use it to |
|---|---|---|
| TERM (15) | `kill PID` | Ask it to exit. Always try this first |
| INT (2) | `kill -INT PID` | Do the same as `Ctrl+C` |
| HUP (1) | `kill -HUP PID` | Make many services reload their config |
| KILL (9) | `kill -9 PID` | End it at once, without cleanup |
| STOP and CONT | `kill -STOP PID` | Pause it, then `kill -CONT PID` to continue |

`kill -9` gives the program no chance to save data or remove lock files. Avoid it for databases such as PostgreSQL and MySQL, which then need to recover when they start.

## When a process won't die

Look at its state:

```bash
ps -o pid,ppid,stat,etime,cmd -p 12345
```

- **`Z` (zombie).** It has already ended and uses no memory or CPU. Its parent hasn't collected the result. Restart the parent process, whose ID is in the `PPID` column.
- **`D` (waiting for a disk or network drive).** Even `kill -9` has to wait. Look for a failing disk or a network share that has gone away in `sudo dmesg | tail`. Sometimes only a reboot helps.
- **It comes back with a new PID.** Something restarts it, such as systemd, Docker, cron or a process manager. Stop that instead.

## Common errors

**"No such process".** It has already ended, or the PID is wrong. Run `pgrep` again.

**"Operation not permitted".** The process belongs to someone else. Check with `ps -fp PID`, and use `sudo` if you're sure.

**"command not found: killall".** Install it with `sudo apt install psmisc`, or use `pkill`.

## Frequently asked questions

### What is the difference between kill and kill -9?

`kill` sends TERM, a request that the program can handle by saving and closing. `kill -9` sends KILL, and the kernel ends the program at once. Use it only when TERM hasn't worked.

### How do I kill a frozen program on the desktop?

Open a terminal and use `pkill` with its name. If the whole screen is frozen, press `Ctrl+Alt+F3`, log in, stop the program there, and go back with `Ctrl+Alt+F1` or `Ctrl+Alt+F2`.

### Can I damage Linux by killing the wrong process?

You can lose unsaved work or end your session, and killing `systemd` user processes or the SSH server can lock you out. Without `sudo`, you can only stop your own processes, so leave it off when you don't need it.
