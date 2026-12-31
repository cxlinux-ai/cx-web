---
title: "How to Check Open Ports on Linux (ss, lsof, nc)"
description: "Check if a port is open on Linux: list listening ports with ss, find the process behind a port, test from outside with nc and understand 0.0.0.0 vs 127.0.0.1."
h1: "How to Check Open and Listening Ports on Linux"
primary: "check port is open linux"
cluster: "Networking"
cxPrompt: "what is listening on port 443"
related: "linux-firewall-ufw, secure-linux-vps, linux-processes, systemctl-manage-services, find-ip-address-linux, kill-process-linux"
updated: 2026-12-23
---

`ss` lists every port a program is listening on, with the process that owns it. Run it with `sudo` so the process names are shown for all users.

```bash
sudo ss -tulpn
sudo ss -ltnp 'sport = :443'
```

<!-- cx -->

## Read the ss output

The flags are `-t` TCP, `-u` UDP, `-l` listening sockets only, `-p` show the process and `-n` numeric ports instead of service names. A typical line looks like this:

```text
Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
tcp   LISTEN 0      4096         0.0.0.0:22        0.0.0.0:*     users:(("sshd",pid=812,fd=3))
```

| Column | Meaning |
|---|---|
| `Netid` | Protocol: `tcp` or `udp` |
| `State` | `LISTEN` for TCP servers; UDP sockets show `UNCONN` |
| `Recv-Q` / `Send-Q` | Queue sizes; for listening sockets, the backlog |
| `Local Address:Port` | The address and port the program is bound to |
| `Peer Address:Port` | The remote side; `*` for a listening socket |
| `Process` | Program name, PID and file descriptor (needs `sudo`) |

## Check one port

The filter in the opening example shows only sockets whose local port is exactly 443 (a plain `grep ':443'` would also match port 4430). `lsof` can filter the same way:

```bash
sudo ss -tulpn 'sport = :443'
sudo lsof -iTCP:443 -sTCP:LISTEN -P -n
sudo lsof -iTCP -sTCP:LISTEN -P -n
```

`lsof` shows the command, PID and user for each listening socket; `-P` and `-n` skip port-name and DNS lookups. If it's missing, install it with `sudo apt install lsof`.

`netstat -tulpn` gives similar output but is legacy. It's in the `net-tools` package, which current Ubuntu and Debian don't install by default; use `ss` instead.

## 127.0.0.1, 0.0.0.0 and ::

The local address tells you **who** can reach the port:

| Local address | Reachable from |
|---|---|
| `127.0.0.1:5432` | This machine only |
| `0.0.0.0:22` | Every IPv4 address on the server |
| `[::]:22` | Every IPv6 address, and usually IPv4 too |
| `*:80` | All addresses |
| `10.0.0.5:6379` | Connections to that one local address, subject to routing and firewall rules |

Binding to one address does not limit which networks can connect to it; only firewall rules restrict the source. A database showing `127.0.0.1` is not exposed to the internet, whatever the firewall says. On Ubuntu you'll also see `127.0.0.53:53`: that is the local DNS stub of `systemd-resolved`, not a public DNS server.

## Test a port from another machine

A socket listening on the server doesn't prove it's reachable: a firewall can still drop the traffic. Test from **another** computer:

```bash
nc -zv 203.0.113.10 443
```

`-z` only checks the connection and `-v` prints the result. On Debian, install it with `sudo apt install netcat-openbsd` if `nc` is missing. "succeeded" means open; "Connection refused" means nothing listens or a firewall rejects it; a long wait then a timeout means a firewall drops the packets.

To check several ports at once, use `nmap`, but only against hosts you own or are authorized to test:

```bash
sudo apt install -y nmap
nmap -p 22,80,443 203.0.113.10
```

## Open a port

A port is "open" only when both of these are true:

- A service is running and listening on it. Start it with `sudo systemctl enable --now nginx` (or your service) and confirm with `ss`. See [Manage services with systemctl](/how-to/systemctl-manage-services).
- The firewall allows it, for example `sudo ufw allow 443/tcp`, plus your cloud provider's firewall if it has one. See [Linux firewall with UFW](/how-to/linux-firewall-ufw).

Opening a firewall port with nothing listening still gives "Connection refused".

## Common errors

**"Address already in use".** Another program already holds the port. Find it with `sudo ss -ltnp 'sport = :80'`, then stop that service or change one of the ports.

**The Process column is empty.** You ran `ss` without `sudo`, so it can't see other users' processes. Rerun with `sudo`.

**The port listens but is unreachable from outside.** It's bound to `127.0.0.1`, or UFW or the provider firewall blocks it. Check the local address first, then `sudo ufw status`.

## Frequently asked questions

### How do I find which program is using a port?

Run `sudo ss -ltnp 'sport = :8080'` and read the `Process` column, or use `sudo lsof -iTCP:8080 -sTCP:LISTEN`. To stop it, see [Linux processes](/how-to/linux-processes).

### Does ss show ports blocked by the firewall?

Yes. `ss` shows what programs listen on, not what the firewall allows. Check the firewall separately with `sudo ufw status`.

### Why do I see the same port twice?

The service listens on IPv4 (`0.0.0.0`) and IPv6 (`[::]`) separately. Both lines belong to the same program.
