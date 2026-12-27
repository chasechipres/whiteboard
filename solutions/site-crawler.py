import heapq
from collections import deque


def tidy(url):
    return url.split("#")[0]


def host(url):
    return url.split("//", 1)[1].split("/", 1)[0]


class Crawler:
    def __init__(self, fetch, tries=1):
        self.fetch = fetch
        self.tries = tries
        self.gave_up = []

    def _links(self, url):
        """Links on the page, or None if it never answered."""
        for _ in range(self.tries):
            try:
                return [tidy(link) for link in self.fetch(url)]
            except OSError:
                pass
        return None

    def crawl(self, start):
        start = tidy(start)
        self.gave_up = []
        answered = []
        found = {start}
        line = deque([start])
        while line:
            url = line.popleft()
            links = self._links(url)
            if links is None:
                self.gave_up.append(url)
                continue
            answered.append(url)
            for link in links:
                if link not in found and host(link) == host(start):
                    found.add(link)
                    line.append(link)
        return sorted(answered)

    def failed(self):
        return sorted(self.gave_up)

    def finish_time(self, start, workers, seconds):
        start = tidy(start)
        found = {start}
        line = deque([start])
        running = []
        started = now = 0
        while line or running:
            while line and len(running) < workers:
                url = line.popleft()
                heapq.heappush(running, (now + seconds(url), started, url))
                started += 1
            now = running[0][0]
            while running and running[0][0] == now:
                url = heapq.heappop(running)[2]
                for link in self._links(url) or []:
                    if link not in found and host(link) == host(start):
                        found.add(link)
                        line.append(link)
        return now
