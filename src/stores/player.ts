import {defineStore, storeToRefs} from "pinia";
import {useDetail, useSongUrl} from "@/utils/api";
import {onMounted, onUnmounted, toRefs, watch} from "vue";
import type {Song} from "@/models/song";
import type {SongUrl} from "@/models/song_url";

const KEYS = {
    volume: 'PLAYER-VOLUME'
}

export const usePlayerStore = defineStore({
    id: "player",
    state: () => ({
        audio: new Audio(),
        loopType: 0,//循环模式 0 单曲循环 1 列表循环 2随机播放
        volume: localStorage.getItem(KEYS.volume)?.toInt() || 60,//音量
        playList: [] as Song[],//播放列表,
        showPlayList: false,
        id: 0,
        url: '',
        songUrl: {} as SongUrl,
        song: {} as Song,
        isPlaying: false, //是否播放中
        isPause: false,//是否暂停
        sliderInput: false,//是否正在拖动进度条
        ended: false,//是否播放结束
        muted: false,//是否静音
        currentTime: 0,//当前播放时间
        duration: 0,//总播放时长
        isLoading: false, //是否正在加载新曲目
        isBuffering: false, //播放中缓冲中
        currentPlayId: 0, //用于竞态控制，当前播放请求的ID
        playCounter: 0, //自增计数器，生成唯一playId
        isChangingTrack: false, //正在切歌中，防止进度条闪烁
    }),
    getters: {
        playListCount: state => {
            return state.playList.length;
        },
        thisIndex: state => {
            return state.playList.findIndex(song => song.id === state.id);
        },
        nextSong(state): Song {
            const {thisIndex, playListCount} = this
            if (thisIndex === playListCount - 1) {
                return state.playList.first();
            } else {
                const nextIndex: number = thisIndex + 1
                return state.playList[nextIndex];
            }
        },
        prevSong(state): Song {
            const {thisIndex} = this
            if (thisIndex === 0) {
                return state.playList.last();
            } else {
                const prevIndex: number = thisIndex - 1
                return state.playList[prevIndex];
            }
        }
    },
    actions: {
        init() {
            this.audio.volume = this.volume / 100;
            this.bindAudioEvents();
        },
        bindAudioEvents() {
            const audio = this.audio;
            
            audio.onplay = () => {
                this.isPlaying = true;
                this.isPause = false;
            };
            
            audio.onplaying = () => {
                this.isLoading = false;
                this.isBuffering = false;
                this.isChangingTrack = false;
            };
            
            audio.onpause = () => {
                this.isPlaying = false;
                this.isPause = true;
            };
            
            audio.onwaiting = () => {
                this.isBuffering = true;
            };
            
            audio.oncanplay = () => {
                this.isBuffering = false;
            };
            
            audio.onended = () => {
                this.isPlaying = false;
                this.ended = true;
            };
        },
        //播放列表里面添加音乐
        pushPlayList(replace: boolean, ...list: Song[]) {
            if (replace) {
                this.playList = list;
                return;
            }
            list.forEach(song => {
                if (this.playList.filter(s => s.id == song.id).length <= 0) {
                    this.playList.push(song)
                }
            })
        },
        clearPlayList() {
            this.songUrl = {} as SongUrl
            this.url = ''
            this.id = 0;
            this.song = {} as Song
            this.isPlaying = false;
            this.isPause = false;
            this.sliderInput = false;
            this.ended = false;
            this.muted = false;
            this.currentTime = 0;
            this.duration = 0;
            this.isLoading = false;
            this.isBuffering = false;
            this.playList = [] as Song[];
            this.showPlayList = false;
            this.currentPlayId = 0;
            this.playCounter = 0;
            this.isChangingTrack = false;
            try {
                this.audio.pause();
                this.audio.src = '';
            } catch (e) {
                console.log(e)
            }
        },
        resetPlayState() {
            this.currentTime = 0;
            this.duration = 0;
            this.ended = false;
            this.isLoading = false;
        },
        async play(id: number) {
            if (id == this.id) return;
            
            this.playCounter++;
            const playId = this.playCounter;
            this.currentPlayId = playId;
            
            this.isChangingTrack = true;
            
            this.resetPlayState();
            
            this.id = id;
            this.isLoading = true;
            this.isBuffering = false;
            
            try {
                this.audio.pause();
                this.audio.src = '';
            } catch (e) {
                console.log(e)
            }
            
            const data = await useSongUrl(id)
            
            if (this.currentPlayId !== playId) {
                return;
            }
            
            if (!data || !data.url) {
                this.isLoading = false;
                console.log('获取播放地址失败');
                return;
            }
            
            try {
                this.audio.src = data.url;
                this.songUrl = data;
                this.url = data.url;
                
                const playPromise = this.audio.play();
                if (playPromise !== undefined) {
                    playPromise.then(() => {
                        if (this.currentPlayId === playId) {
                            this.songDetail();
                        }
                    }).catch(err => {
                        console.log('播放失败:', err);
                        if (this.currentPlayId === playId) {
                            this.isLoading = false;
                            this.isPlaying = false;
                            this.isChangingTrack = false;
                        }
                    });
                } else {
                    this.songDetail();
                }
            } catch (err) {
                console.log('播放异常:', err);
                if (this.currentPlayId === playId) {
                    this.isLoading = false;
                    this.isPlaying = false;
                    this.isChangingTrack = false;
                }
            }
        },
        //播放结束
        playEnd() {
            console.log('播放结束')
            switch (this.loopType) {
                case 0:
                    this.rePlay()
                    break;
                case 1:
                    this.next()
                    break;
                case 2:
                    this.randomPlay()
                    break;
            }
        },
        async songDetail() {
            this.song = await useDetail(this.id)

            this.pushPlayList(false, this.song)
        },
        //重新播放
        rePlay() {
            setTimeout(() => {
                this.currentTime = 0;
                this.audio.play()
            }, 1500)
        },
        //下一曲
        next() {
            if (this.loopType === 2) {
                this.randomPlay()
            } else {
                this.play(this.nextSong.id)
            }

        },
        //上一曲
        prev() {
            this.play(this.prevSong.id)
        },
        //随机播放
        randomPlay() {
            this.play(this.playList.sample().id)
        },
        //播放、暂停
        togglePlay() {
            if (!this.id) return;
            if (this.audio.paused) {
                this.audio.play().catch(err => {
                    console.log('播放失败:', err);
                });
            } else {
                this.audio.pause();
            }
        },
        setPlay() {
            if (!this.id) return;
            this.audio.play().catch(err => {
                console.log('播放失败:', err);
            });
        },
        setPause() {
            if (!this.id) return;
            this.audio.pause();
        },
        //切换循环类型
        toggleLoop() {
            if (this.loopType == 2) {
                this.loopType = 0;
            } else {
                this.loopType++;
            }
        },
        //静音切换
        toggleMuted() {
            this.muted = !this.muted
            this.audio.muted = this.muted
        },
        //音量设置
        setVolume(n: number) {
            n = n > 100 ? 100 : n
            n = n < 0 ? 0 : n
            this.volume = n
            this.audio.volume = n / 100
            localStorage.setItem('PLAYER-VOLUME', n.toString())
        },
        //修改播放时间
        onSliderChange(val: number) {
            this.sliderInput = false;
            try {
                this.audio.currentTime = val;
            } catch (e) {
                console.log(e);
            }
            this.currentTime = val;
        },
        //播放时间拖动中
        onSliderInput(val: number) {
            this.sliderInput = true;
        },
        //定时器
        interval() {
            this.ended = this.audio.ended;
            
            if (this.isChangingTrack) {
                return;
            }
            
            const audioDuration = this.audio.duration;
            if (isFinite(audioDuration) && audioDuration > 0) {
                this.duration = Math.floor(audioDuration);
            }
            
            if (!this.sliderInput) {
                const audioCurrentTime = this.audio.currentTime;
                if (isFinite(audioCurrentTime)) {
                    this.currentTime = Math.floor(audioCurrentTime);
                }
            }
        }
    }
})


export const userPlayerInit = () => {
    let timer: NodeJS.Timer;
    const {init, interval, playEnd} = usePlayerStore()

    const {ended} = storeToRefs(usePlayerStore())

    //监听播放结束
    watch(ended, ended => {
        if (!ended) return
        playEnd()
    })

    //启动定时器
    onMounted(() => {
        init()
        console.log('启动定时器')
        timer = setInterval(interval, 1000)
    })
    //清除定时器
    onUnmounted(() => {
        console.log('清除定时器')
        clearInterval(timer)
    })
}
