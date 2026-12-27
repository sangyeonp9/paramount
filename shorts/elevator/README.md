# 쇼츠: 엘리베이터 줄이 전부 끊어지면?

33.5초, 1080×1920, 30fps. 같은 대본을 세 모양으로 그린다: `smooth`(3D 미니어처), `voxel`(블록), `anime`(일본 애니메이션풍 3D).

`anime2d`는 3D 없이 `anime2d.js`로 그린 2D 셀 애니메이션이다. 1945년 장면을 뺀 25.1초, 24fps이고 묶음 파일(bundle.js) 없이 바로 `node render.js anime2d $W`로 만든다.

```bash
W=<작업 폴더>; mkdir -p $W; npm --prefix $W i three esbuild
NODE_PATH=$W/node_modules $W/node_modules/.bin/esbuild scene.js --bundle --format=iife --outfile=$W/bundle.js
BUNDLE=$W node render.js voxel $W --still 0.5,18   # 정지 화면
BUNDLE=$W node render.js voxel $W                  # 전체(글자·소리 없음)
python3 sound.py voxel $W/voxel.wav                # 소리(외부 음원 없음, numpy 필요)
ffmpeg -i $W/voxel_0000.mp4 -i $W/voxel.wav -c:v copy -c:a aac -t 33.5 $W/raw.mp4
node ../../.claude/skills/shorts-motion/scripts/render.js 자막_voxel.json --video $W/raw.mp4 --out $W/완성.mp4
```

사실 근거: 비상정지 작동 속도(정격속도의 115% 이상) https://www.dir.ca.gov/Title8/3036.html ·
1945년 추락과 생존 https://www.guinnessworldrecords.com/world-records/73541-longest-fall-survived-in-a-lift-elevator ·
과속조절기 줄 절단 https://elevatorworld.com/?p=15405

속도 변화, 장치 모양, 떨어지는 시간은 이해를 돕기 위해 느리고 단순하게 그린 것이다.
